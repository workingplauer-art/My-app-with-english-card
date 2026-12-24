const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const express = require('express');
const Database = require('better-sqlite3');
const { randomCardsHandler } = require('./randomCards');

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || '/data';
const DB_PATH = path.join(DATA_DIR, 'club.db');
const SESSION_TTL_MS = 30 * 864e5;

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(DB_PATH);
db.pragma('foreign_keys = ON');
try { db.pragma('journal_mode = WAL'); } catch (e) {
  console.warn('[storage] WAL недоступен:', e.message);
}

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const j = (v, fallback) => {
  try { return JSON.parse(v); } catch { return fallback; }
};

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  pass TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'A2',
  goal INTEGER NOT NULL DEFAULT 5, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  device_info TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'A2',
  status TEXT NOT NULL DEFAULT 'new', priority TEXT NOT NULL DEFAULT 'normal',
  seats INTEGER NOT NULL DEFAULT 4, notes TEXT NOT NULL DEFAULT '',
  client TEXT NOT NULL DEFAULT '{}', address TEXT NOT NULL DEFAULT '{}',
  geo TEXT NOT NULL DEFAULT '{}', photos TEXT NOT NULL DEFAULT '[]',
  scheduled_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_bookings_user ON bookings(user_id, scheduled_at DESC);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  status TEXT NOT NULL, comment TEXT NOT NULL DEFAULT '', at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_events ON events(booking_id, at);
CREATE TABLE IF NOT EXISTS words (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word TEXT NOT NULL, payload TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, word)
);
CREATE TABLE IF NOT EXISTS learning_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  remembered INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_learning_events_user_date
  ON learning_events(user_id, created_at);
`);

/*
 * Совместимость со старой схемой sessions, где token был PRIMARY KEY.
 * Существующие токены сохраняются. Уникального индекса user_id нет:
 * одному аккаунту разрешено иметь несколько активных устройств.
 */
const sessionCols = db.prepare('PRAGMA table_info(sessions)').all().map((c) => c.name);
if (!sessionCols.includes('id') || !sessionCols.includes('device_info') || !sessionCols.includes('created_at')) {
  db.transaction(() => {
    db.exec(`CREATE TABLE sessions_v2 (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT UNIQUE NOT NULL,
      device_info TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    )`);
    const rows = db.prepare('SELECT token,user_id,expires_at FROM sessions').all();
    const insert = db.prepare(
      'INSERT INTO sessions_v2 (id,user_id,token,device_info,created_at,expires_at) VALUES (?,?,?,?,?,?)'
    );
    for (const row of rows) {
      insert.run(uid(), row.user_id, row.token, 'устройство до обновления',
        Math.max(0, row.expires_at - SESSION_TTL_MS), row.expires_at);
    }
    db.exec('DROP TABLE sessions');
    db.exec('ALTER TABLE sessions_v2 RENAME TO sessions');
  })();
}
db.exec('DROP INDEX IF EXISTS ux_sessions_user');
db.exec('DROP INDEX IF EXISTS ix_sessions_user');
db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
}, 3600e3).unref();

const STATUSES = ['new', 'confirmed', 'attended', 'cancelled'];
const PRIORITIES = ['low', 'normal', 'high'];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(String(password), salt, 64).toString('hex')}`;
}
function checkPassword(password, stored) {
  const [salt, key] = String(stored).split(':');
  if (!salt || !key) return false;
  const test = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return test.length === key.length &&
    crypto.timingSafeEqual(Buffer.from(test, 'hex'), Buffer.from(key, 'hex'));
}
function publicUser(user) {
  return {
    id: user.id, email: user.email, login: user.email.split('@')[0],
    name: user.name, level: user.level, dailyGoal: user.goal
  };
}
const deviceInfo = (req) =>
  String(req.headers['x-device-info'] || req.headers['user-agent'] || '').slice(0, 200);

function issue(user, info = '') {
  const token = crypto.randomBytes(32).toString('hex');
  const id = uid();
  const createdAt = Date.now();
  // Не удаляем другие сессии пользователя: каждое устройство получает свой токен.
  db.prepare(`INSERT INTO sessions
    (id,user_id,token,device_info,created_at,expires_at) VALUES (?,?,?,?,?,?)`)
    .run(id, user.id, token, String(info).slice(0, 200),
      createdAt, createdAt + SESSION_TTL_MS);
  return { token, sessionId: id, user: publicUser(user) };
}

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Device-Info');
  res.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

function auth(req, res, next) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const row = db.prepare(`
    SELECT s.id AS session_id, u.* FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?
  `).get(token, Date.now());
  if (!row) return res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
  req.user = row;
  req.sessionId = row.session_id;
  next();
}

const withEvents = (row) => ({
  id: row.id, topic: row.topic, level: row.level, status: row.status,
  priority: row.priority, seats: row.seats, notes: row.notes,
  client: j(row.client, {}), address: j(row.address, {}),
  geo: j(row.geo, {}), photos: j(row.photos, []),
  scheduledAt: row.scheduled_at, createdAt: row.created_at, updatedAt: row.updated_at,
  statusHistory: db.prepare(
    'SELECT status,comment,at FROM events WHERE booking_id = ? ORDER BY at'
  ).all(row.id)
});
const getBooking = (id, userId) => {
  const row = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(id, userId);
  return row ? withEvents(row) : null;
};
const addEvent = (bookingId, status, comment, at) =>
  db.prepare('INSERT INTO events (id,booking_id,status,comment,at) VALUES (?,?,?,?,?)')
    .run(uid(), bookingId, status, comment || '', at || now());

function normalizeBooking(b) {
  const timestamp = now();
  const scheduled = b.scheduledAt && !Number.isNaN(new Date(b.scheduledAt).getTime())
    ? b.scheduledAt : timestamp;
  return {
    topic: String(b.topic || '').trim().slice(0, 120),
    level: String(b.level || 'A2'),
    status: STATUSES.includes(b.status) ? b.status : 'new',
    priority: PRIORITIES.includes(b.priority) ? b.priority : 'normal',
    seats: Math.min(20, Math.max(1, Number(b.seats) || 4)),
    notes: String(b.notes || '').slice(0, 1000),
    client: JSON.stringify(b.client || {}),
    address: JSON.stringify(b.address || {}),
    geo: JSON.stringify(b.geo || {}),
    photos: JSON.stringify(Array.isArray(b.photos) ? b.photos.slice(0, 4) : []),
    scheduled_at: scheduled,
    created_at: b.createdAt || timestamp,
    updated_at: timestamp
  };
}

app.get('/api/health', (_req, res) => res.json({
  ok: true, service: 'club-api', mode: 'multi-device',
  users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
  sessions: db.prepare('SELECT COUNT(*) c FROM sessions WHERE expires_at > ?').get(Date.now()).c,
  journal: db.pragma('journal_mode', { simple: true })
}));

app.post('/api/auth/signup', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (name.length < 2) return res.status(400).json({ error: 'Введите имя (от 2 символов).' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Введите корректную почту.' });
  if (password.length < 6) return res.status(400).json({ error: 'Пароль — минимум 6 символов.' });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'Такая почта уже зарегистрирована. Войдите.' });
  }
  const user = {
    id: uid(), email, name, pass: hashPassword(password),
    level: 'A2', goal: 5, created_at: now()
  };
  const create = db.transaction(() => {
    db.prepare(`INSERT INTO users (id,email,name,pass,level,goal,created_at)
      VALUES (@id,@email,@name,@pass,@level,@goal,@created_at)`).run(user);
    return issue(user, deviceInfo(req));
  });
  res.json(create());
});

const signin = (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !checkPassword(String(req.body?.password || ''), user.pass)) {
    return res.status(401).json({ error: 'Неверная почта или пароль.' });
  }
  res.json(issue(user, deviceInfo(req)));
};
app.post('/api/auth/signin', signin);
app.post('/api/auth/login', signin);

const signout = (req, res) => {
  db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?')
    .run(req.sessionId, req.user.id);
  res.json({ ok: true });
};
app.post('/api/auth/signout', auth, signout);
app.post('/api/auth/logout', auth, signout);

app.get('/api/auth/sessions', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT id,device_info,created_at,expires_at FROM sessions
    WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC
  `).all(req.user.id, Date.now());
  res.json(rows.map((row) => ({
    id: row.id, deviceInfo: row.device_info, createdAt: row.created_at,
    expiresAt: row.expires_at, current: row.id === req.sessionId
  })));
});

app.post('/api/auth/reset', (_req, res) => {
  res.status(501).json({ error: 'Сброс пароля пока не подключён. Письмо не отправлено.' });
});
app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));
app.patch('/api/me', auth, (req, res) => {
  const body = req.body || {};
  const name = body.name !== undefined ? String(body.name).trim().slice(0, 60) : req.user.name;
  const level = body.level !== undefined ? String(body.level) : req.user.level;
  const goal = body.dailyGoal !== undefined
    ? Math.min(100, Math.max(1, Number(body.dailyGoal) || 5)) : req.user.goal;
  db.prepare('UPDATE users SET name=?,level=?,goal=? WHERE id=?')
    .run(name || 'Ученик', level, goal, req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)) });
});

app.get('/api/bookings', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM bookings WHERE user_id=? ORDER BY scheduled_at DESC')
    .all(req.user.id).map(withEvents));
});
app.post('/api/bookings', auth, (req, res) => {
  const b = normalizeBooking(req.body || {});
  if (b.topic.length < 2) return res.status(400).json({ error: 'Укажите тему встречи.' });
  if (!j(b.client, {})?.name) return res.status(400).json({ error: 'Укажите имя клиента.' });
  const candidate = req.body?.id;
  const id = typeof candidate === 'string' && /^local-[a-z0-9-]{10,100}$/.test(candidate)
    ? candidate : uid();
  const existing = getBooking(id, req.user.id);
  if (existing) return res.json(existing);
  if (db.prepare('SELECT id FROM bookings WHERE id=?').get(id)) {
    return res.status(409).json({ error: 'Конфликт ID заявки.' });
  }
  db.transaction(() => {
    db.prepare(`INSERT INTO bookings
      (id,user_id,topic,level,status,priority,seats,notes,client,address,geo,photos,scheduled_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, req.user.id, b.topic, b.level, b.status, b.priority, b.seats, b.notes,
        b.client, b.address, b.geo, b.photos, b.scheduled_at, b.created_at, b.updated_at);
    addEvent(id, b.status, 'Заявка создана', b.created_at);
  })();
  res.json(getBooking(id, req.user.id));
});
app.patch('/api/bookings/:id', auth, (req, res) => {
  const current = db.prepare('SELECT * FROM bookings WHERE id=? AND user_id=?')
    .get(req.params.id, req.user.id);
  if (!current) return res.status(404).json({ error: 'Заявка не найдена.' });
  const p = req.body || {};
  const b = normalizeBooking({
    topic: p.topic ?? current.topic, level: p.level ?? current.level,
    status: p.status ?? current.status, priority: p.priority ?? current.priority,
    seats: p.seats ?? current.seats, notes: p.notes ?? current.notes,
    client: p.client ?? j(current.client, {}), address: p.address ?? j(current.address, {}),
    geo: p.geo ?? j(current.geo, {}), photos: p.photos ?? j(current.photos, []),
    scheduledAt: p.scheduledAt ?? current.scheduled_at, createdAt: current.created_at
  });
  if (b.topic.length < 2 || !j(b.client, {})?.name) {
    return res.status(400).json({ error: 'Укажите тему и имя клиента.' });
  }
  db.transaction(() => {
    db.prepare(`UPDATE bookings SET topic=?,level=?,status=?,priority=?,seats=?,notes=?,
      client=?,address=?,geo=?,photos=?,scheduled_at=?,updated_at=? WHERE id=?`)
      .run(b.topic, b.level, b.status, b.priority, b.seats, b.notes, b.client,
        b.address, b.geo, b.photos, b.scheduled_at, b.updated_at, current.id);
    if (b.status !== current.status) addEvent(current.id, b.status, 'Статус изменён');
  })();
  res.json(getBooking(current.id, req.user.id));
});
app.post('/api/bookings/:id/status', auth, (req, res) => {
  const status = String(req.body?.status || '');
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Недопустимый статус.' });
  const current = db.prepare('SELECT * FROM bookings WHERE id=? AND user_id=?')
    .get(req.params.id, req.user.id);
  if (!current) return res.status(404).json({ error: 'Заявка не найдена.' });
  if (current.status === status) return res.json(getBooking(current.id, req.user.id));
  const timestamp = now();
  db.transaction(() => {
    db.prepare('UPDATE bookings SET status=?,updated_at=? WHERE id=?')
      .run(status, timestamp, current.id);
    addEvent(current.id, status, String(req.body?.comment || 'Статус изменён'), timestamp);
  })();
  res.json(getBooking(current.id, req.user.id));
});
app.delete('/api/bookings/:id', auth, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: true, id: req.params.id });
});

/* Старый маршрут seed оставлен для совместимости, но не создаёт данные сам.
   Он принимает только явно переданные пользователем записи. */
app.post('/api/bookings/seed', auth, (req, res) => {
  const list = Array.isArray(req.body?.items) ? req.body.items.slice(0, 60) : [];
  if (!list.length) return res.status(400).json({ error: 'Пустой список данных.' });
  const existing = db.prepare('SELECT * FROM bookings WHERE user_id=? ORDER BY scheduled_at DESC')
    .all(req.user.id);
  if (existing.length) return res.json(existing.map(withEvents));
  const insert = db.prepare(`INSERT INTO bookings
    (id,user_id,topic,level,status,priority,seats,notes,client,address,geo,photos,scheduled_at,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  db.transaction((items) => {
    for (const item of items) {
      const b = normalizeBooking(item);
      const id = uid();
      insert.run(id, req.user.id, b.topic, b.level, b.status, b.priority, b.seats, b.notes,
        b.client, b.address, b.geo, b.photos, b.scheduled_at, b.created_at, b.updated_at);
      const history = Array.isArray(item.statusHistory) && item.statusHistory.length
        ? item.statusHistory : [{ status: b.status, at: b.created_at, comment: 'Заявка создана' }];
      history.forEach((event) => addEvent(id, event.status, event.comment, event.at));
    }
  })(list);
  res.json(db.prepare('SELECT * FROM bookings WHERE user_id=? ORDER BY scheduled_at DESC')
    .all(req.user.id).map(withEvents));
});

app.get('/api/words', auth, (req, res) => {
  res.json(db.prepare('SELECT word,payload,created_at FROM words WHERE user_id=? ORDER BY created_at DESC')
    .all(req.user.id).map((row) => ({
      word: row.word, payload: j(row.payload, {}), createdAt: row.created_at
    })));
});
app.post('/api/words', auth, (req, res) => {
  const word = String(req.body?.word || '').toLowerCase().trim();
  if (!word) return res.status(400).json({ error: 'Пустое слово.' });
  db.prepare(`INSERT INTO words (user_id,word,payload,created_at) VALUES (?,?,?,?)
    ON CONFLICT(user_id,word) DO UPDATE SET payload=excluded.payload`)
    .run(req.user.id, word, JSON.stringify(req.body?.payload || {}), now());
  res.json({ ok: true });
});
app.delete('/api/words/:word', auth, (req, res) => {
  db.prepare('DELETE FROM words WHERE user_id=? AND word=?')
    .run(req.user.id, String(req.params.word).toLowerCase());
  res.json({ ok: true });
});

/* Случайные слова из внешнего словаря. Требуется авторизация. */
app.get('/api/cards/random', auth, randomCardsHandler);

/* Сохраняем только фактические ответы пользователя. */
app.post('/api/learning/events', auth, (req, res) => {
  const word = String(req.body?.word || '').trim().toLowerCase();
  const difficulty = String(req.body?.difficulty || '');
  const remembered = req.body?.remembered === true;
  if (!/^[a-z][a-z -]{1,39}$/.test(word)) {
    return res.status(400).json({ error: 'Некорректное слово.' });
  }
  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    return res.status(400).json({ error: 'Некорректная сложность.' });
  }
  db.prepare(`INSERT INTO learning_events
    (id,user_id,word,difficulty,remembered,created_at) VALUES (?,?,?,?,?,?)`)
    .run(uid(), req.user.id, word, difficulty, remembered ? 1 : 0, now());
  res.json({ ok: true });
});

app.get('/api/learning/stats', auth, (req, res) => {
  const total = db.prepare(`SELECT COUNT(*) AS answers,
    SUM(CASE WHEN remembered=1 THEN 1 ELSE 0 END) AS remembered,
    COUNT(DISTINCT word) AS uniqueWords
    FROM learning_events WHERE user_id=?`).get(req.user.id);
  const today = db.prepare(`SELECT COUNT(*) AS answers,
    SUM(CASE WHEN remembered=1 THEN 1 ELSE 0 END) AS remembered
    FROM learning_events WHERE user_id=? AND date(created_at)=date('now')`)
    .get(req.user.id);
  const week = db.prepare(`SELECT date(created_at) AS day, COUNT(*) AS answers
    FROM learning_events WHERE user_id=? AND created_at >= datetime('now','-6 days')
    GROUP BY date(created_at)`).all(req.user.id);
  res.json({
    totalAnswers: total.answers || 0,
    remembered: total.remembered || 0,
    uniqueWords: total.uniqueWords || 0,
    todayAnswers: today.answers || 0,
    todayRemembered: today.remembered || 0,
    week
  });
});

app.use((_req, res) => res.status(404).json({ error: 'Маршрут не найден.' }));
app.use((err, _req, res, _next) => {
  console.error('[api]', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`club-api слушает 0.0.0.0:${PORT}; БД: ${DB_PATH}`);
});