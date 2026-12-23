/**
 * Backend «Разговорный клуб»: Express + SQLite.
 * Multi-device sessions: один пользователь — много активных сессий.
 * Вход с нового устройства добавляет сессию и не завершает прежние.
 * Выход удаляет только сессию текущего устройства.
 * БД в /data (постоянный диск Amvera), пароли scrypt, сессии-токены.
 *
 * Стартовый блок устойчив к:
 *  - старой схеме дня 7 (миграция с сохранением действующих токенов);
 *  - файлам БД, принадлежащим другому пользователю (root -> 1337): автопересоздание копий;
 *  - данным, оставшимся в горячем -wal (копируется вместе с основным файлом);
 *  - неработающему WAL на конкретном монтировании (fallback на журнал DELETE).
 */
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const express = require('express');
const Database = require('better-sqlite3');

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || '/data';
const DB_PATH = path.join(DATA_DIR, 'club.db');
const SESSION_TTL_MS = 30 * 864e5; // 30 дней
const TRIO = [DB_PATH, DB_PATH + '-wal', DB_PATH + '-shm'];

// ---------- Хранилище: диагностика, права, автопочинка, режим журнала ----------
function canWrite(p) { try { fs.accessSync(p, fs.constants.W_OK); return true; } catch { return false; } }
function describe(p) {
  try { const st = fs.statSync(p); return `${p} | mode=${(st.mode & 0o777).toString(8)} uid=${st.uid} gid=${st.gid} size=${st.size}`; }
  catch { return `${p} | отсутствует`; }
}
function storageFatal(reason) {
  console.error('==============================================================');
  console.error('[storage] НЕТ ПРАВА ЗАПИСИ В БАЗУ. Сервер остановлен, данные НЕ изменены.');
  console.error(`[storage] Причина: ${reason}`);
  console.error(`[storage] процесс: uid=${process.getuid ? process.getuid() : '?'} gid=${process.getgid ? process.getgid() : '?'}`);
  console.error('[storage] ' + describe(DATA_DIR));
  for (const p of TRIO) console.error('[storage] ' + describe(p));
  console.error('[storage] Что проверить в Amvera:');
  console.error('[storage] 1. «Хранилище»: постоянное хранилище подключено к проекту и не заморожено.');
  console.error('[storage] 2. «Конфигурация»: persistenceMount=/data; лучше значения из amvera.yml (Node 22, scriptName=server.js, без build.skip).');
  console.error('[storage] 3. Если каталог /data недоступен для записи — автопочинка невозможна: обратитесь в поддержку Amvera с этим логом.');
  console.error('[storage] Удалять /data/club.db НЕ нужно — в нём (и в club.db-wal) аккаунты.');
  console.error('==============================================================');
  process.exit(1);
}

try { fs.mkdirSync(DATA_DIR, { recursive: true }); }
catch (e) { storageFatal(`не удалось создать каталог ${DATA_DIR}: ${e.message}`); }

// Каталогу нужна запись: SQLite создаёт в нём служебные файлы журнала.
let dirWritable = true;
try {
  const probeFile = path.join(DATA_DIR, '.write-test');
  fs.writeFileSync(probeFile, String(Date.now()));
  fs.unlinkSync(probeFile);
} catch (e) {
  dirWritable = false;
  console.warn(`[storage] Каталог ${DATA_DIR} недоступен для записи: ${e.message}`);
}

// Файлы БД читаемы, но принадлежат другому пользователю (например, root после прошлого
// деплоя или ручного восстановления бэкапа), а каталог доступен для записи.
// Лечение: копируем db+wal в новые файлы от имени текущего процесса и подменяем
// оригиналы переименованием (rename требует прав только на каталог).
// ВАЖНО: данные могут целиком лежать в -wal, поэтому копируем ОБА файла.
// -shm не копируем — SQLite пересоздаёт его при открытии. Оригиналы сохраняем.
function rescueFiles() {
  const stamp = Date.now();
  const tmpDb = `${DB_PATH}.rescue-${stamp}`;
  const tmpWal = `${tmpDb}-wal`;
  const walSrc = DB_PATH + '-wal';
  const shmSrc = DB_PATH + '-shm';
  const haveWal = fs.existsSync(walSrc) && fs.statSync(walSrc).size > 0;
  const moves = [];
  const move = (from, to) => { fs.renameSync(from, to); moves.push([to, from]); };
  try {
    console.warn(`[storage] Файлы БД принадлежат другому пользователю. Пересоздаю копии от uid=${process.getuid ? process.getuid() : '?'}...`);
    fs.copyFileSync(DB_PATH, tmpDb);
    if (haveWal) fs.copyFileSync(walSrc, tmpWal);
    move(DB_PATH, `${DB_PATH}.root-backup-${stamp}`);
    if (fs.existsSync(walSrc)) move(walSrc, `${walSrc}.root-backup-${stamp}`);
    if (fs.existsSync(shmSrc)) move(shmSrc, `${shmSrc}.root-backup-${stamp}`);
    move(tmpDb, DB_PATH);
    if (haveWal) move(tmpWal, walSrc);
    try { fs.chmodSync(DB_PATH, 0o666); } catch {}
    if (haveWal) { try { fs.chmodSync(walSrc, 0o666); } catch {} }
    console.log(`[storage] Копии созданы. Оригиналы сохранены рядом как *.root-backup-${stamp}`);
  } catch (e) {
    // Откат: возвращаем всё как было, временные копии удаляем.
    for (const [a, b] of moves.reverse()) { try { fs.renameSync(a, b); } catch {} }
    for (const p of [tmpDb, tmpWal]) { try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch {} }
    storageFatal(`не удалось пересоздать файлы БД: ${e.message}`);
  }
}

const foreignFiles = TRIO.some((p) => fs.existsSync(p) && !canWrite(p));
if (foreignFiles) {
  if (!dirWritable) storageFatal('файлы БД недоступны для записи, и каталог тоже — автопочинка невозможна');
  if (fs.existsSync(DB_PATH)) {
    rescueFiles();
  } else {
    // Осиротевшие -wal/-shm от удалённой БД не должны мешать созданию новой.
    for (const p of [DB_PATH + '-wal', DB_PATH + '-shm']) {
      if (fs.existsSync(p) && !canWrite(p)) {
        try { fs.renameSync(p, `${p}.root-backup-${Date.now()}`); }
        catch (e) { storageFatal(`не удалось убрать осиротевший файл ${p}: ${e.message}`); }
      }
    }
  }
}

let db;
try { db = new Database(DB_PATH); }
catch (e) { storageFatal(`не удалось открыть ${DB_PATH}: ${e.message}`); }
db.pragma('foreign_keys = ON');

// Реальная проба записи: создаём и удаляем служебную таблицу в транзакции.
const writeProbe = () => db.transaction(() => {
  db.exec('CREATE TABLE IF NOT EXISTS _write_probe (id INTEGER)');
  db.exec('DROP TABLE _write_probe');
})();

// WAL быстрее, но на некоторых монтированиях не работает — fallback на DELETE.
let journalMode = null;
let lastWriteError = null;
for (const mode of ['WAL', 'DELETE']) {
  try {
    db.pragma(`journal_mode = ${mode}`);
    writeProbe();
    journalMode = db.pragma('journal_mode', { simple: true });
    break;
  } catch (e) {
    lastWriteError = e;
    console.warn(`[storage] journal_mode=${mode}: проба записи не прошла (${e.code || e.message})`);
  }
}
if (!journalMode) storageFatal(`SQLite не может писать в базу: ${lastWriteError ? lastWriteError.message : 'неизвестно'}`);

// Переносим накопленный WAL в основной файл (гигиена после rescue/сбоя).
try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch {}
const integrity = db.pragma('integrity_check', { simple: true });
if (integrity !== 'ok') storageFatal(`integrity_check вернул: ${integrity}. Оригиналы сохранены в *.root-backup-* — не удаляйте их.`);

// Профилактика: делаем файлы доступными на запись и другим uid (платформа может
// снова сменить пользователя при деплое). Учебный проект на приватном диске.
for (const p of TRIO) { try { if (fs.existsSync(p)) fs.chmodSync(p, 0o666); } catch {} }
console.log(`[storage] Запись OK. journal_mode=${journalMode}, integrity=ok, каталог ${DATA_DIR}`);

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const j = (v, d) => { try { return JSON.parse(v); } catch { return d; } };

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  pass TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'A2',
  goal INTEGER NOT NULL DEFAULT 5, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  device_info TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS ix_sessions_expires ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'A2',
  status TEXT NOT NULL DEFAULT 'new', priority TEXT NOT NULL DEFAULT 'normal',
  seats INTEGER NOT NULL DEFAULT 4, notes TEXT NOT NULL DEFAULT '',
  client TEXT NOT NULL DEFAULT '{}', address TEXT NOT NULL DEFAULT '{}',
  geo TEXT NOT NULL DEFAULT '{}', photos TEXT NOT NULL DEFAULT '[]',
  scheduled_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_bookings_user ON bookings(user_id, scheduled_at DESC);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  status TEXT NOT NULL, comment TEXT NOT NULL DEFAULT '', at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_events ON events(booking_id, at);
CREATE TABLE IF NOT EXISTS words (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word TEXT NOT NULL, payload TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, word));
`);

// --- Миграция схемы дня 7 -> multi-device (существующие данные не удаляются) ---
db.exec('DROP INDEX IF EXISTS ux_sessions_user');
const sessionCols = db.prepare('PRAGMA table_info(sessions)').all().map((c) => c.name);
if (!sessionCols.includes('id') || !sessionCols.includes('device_info') || !sessionCols.includes('created_at')) {
  // Старая таблица (token PRIMARY KEY). Пересобираем с сохранением действующих токенов.
  db.transaction(() => {
    db.exec(`CREATE TABLE sessions_v2 (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT UNIQUE NOT NULL,
      device_info TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL)`);
    const rows = db.prepare('SELECT token, user_id, expires_at FROM sessions').all();
    const ins = db.prepare('INSERT INTO sessions_v2 (id,user_id,token,device_info,created_at,expires_at) VALUES (?,?,?,?,?,?)');
    for (const r of rows) ins.run(uid(), r.user_id, r.token, 'устройство до обновления', Math.max(0, r.expires_at - SESSION_TTL_MS), r.expires_at);
    db.exec('DROP TABLE sessions');
    db.exec('ALTER TABLE sessions_v2 RENAME TO sessions');
    db.exec('CREATE INDEX IF NOT EXISTS ix_sessions_user ON sessions(user_id)');
    db.exec('CREATE INDEX IF NOT EXISTS ix_sessions_expires ON sessions(expires_at)');
  })();
}
// Удаляются только просроченные сессии. «Дубликаты» по user_id теперь легальны.
db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
setInterval(() => { db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now()); }, 3600e3).unref();
console.log(`[storage] Пользователей: ${db.prepare('SELECT COUNT(*) c FROM users').get().c}, активных сессий: ${db.prepare('SELECT COUNT(*) c FROM sessions WHERE expires_at > ?').get(Date.now()).c}`);

const STATUSES = ['new', 'confirmed', 'attended', 'cancelled'];
const PRIORITIES = ['low', 'normal', 'high'];

function hashPassword(p) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(String(p), salt, 64).toString('hex')}`;
}
function checkPassword(p, stored) {
  const [salt, key] = String(stored).split(':');
  if (!salt || !key) return false;
  const test = crypto.scryptSync(String(p), salt, 64).toString('hex');
  return test.length === key.length && crypto.timingSafeEqual(Buffer.from(test, 'hex'), Buffer.from(key, 'hex'));
}
function publicUser(u) {
  return { id: u.id, email: u.email, login: u.email.split('@')[0], name: u.name, level: u.level, dailyGoal: u.goal };
}
const deviceInfo = (req) => String(req.headers['x-device-info'] || req.headers['user-agent'] || '').slice(0, 200);

function issue(u, info = '') {
  const token = crypto.randomBytes(32).toString('hex');
  const id = uid();
  const createdAt = Date.now();
  // Multi-device: прежние сессии пользователя НЕ удаляются — добавляется новая запись.
  db.prepare('INSERT INTO sessions (id,user_id,token,device_info,created_at,expires_at) VALUES (?,?,?,?,?,?)')
    .run(id, u.id, token, String(info).slice(0, 200), createdAt, createdAt + SESSION_TTL_MS);
  return { token, sessionId: id, user: publicUser(u) };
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
  const row = db.prepare('SELECT s.id AS session_id, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?').get(token, Date.now());
  if (!row) return res.status(401).json({ error: 'Сессия недействительна или истекла. Войдите снова.' });
  req.user = row;
  req.sessionId = row.session_id;
  req.sessionToken = token;
  next();
}

const withEvents = (r) => ({
  id: r.id, topic: r.topic, level: r.level, status: r.status, priority: r.priority,
  seats: r.seats, notes: r.notes,
  client: j(r.client, {}), address: j(r.address, {}), geo: j(r.geo, {}), photos: j(r.photos, []),
  scheduledAt: r.scheduled_at, createdAt: r.created_at, updatedAt: r.updated_at,
  statusHistory: db.prepare('SELECT status,comment,at FROM events WHERE booking_id = ? ORDER BY at').all(r.id),
});
const getBooking = (id, userId) => {
  const r = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(id, userId);
  return r ? withEvents(r) : null;
};
const addEvent = (bookingId, status, comment, at) =>
  db.prepare('INSERT INTO events (id,booking_id,status,comment,at) VALUES (?,?,?,?,?)').run(uid(), bookingId, status, comment || '', at || now());
function normalize(b) {
  const t = now();
  const scheduled = b.scheduledAt && !Number.isNaN(new Date(b.scheduledAt).getTime()) ? b.scheduledAt : t;
  return {
    topic: String(b.topic || '').trim().slice(0, 120),
    level: String(b.level || 'A2'),
    status: STATUSES.includes(b.status) ? b.status : 'new',
    priority: PRIORITIES.includes(b.priority) ? b.priority : 'normal',
    seats: Math.min(20, Math.max(1, Number(b.seats) || 4)),
    notes: String(b.notes || '').slice(0, 1000),
    client: JSON.stringify(b.client || {}), address: JSON.stringify(b.address || {}),
    geo: JSON.stringify(b.geo || {}), photos: JSON.stringify(Array.isArray(b.photos) ? b.photos.slice(0, 4) : []),
    scheduled_at: scheduled, created_at: b.createdAt || t, updated_at: t,
  };
}

app.get('/api/health', (_req, res) => res.json({
  ok: true, service: 'club-api',
  users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
  sessions: db.prepare('SELECT COUNT(*) c FROM sessions WHERE expires_at > ?').get(Date.now()).c,
  journal: journalMode,
}));

app.post('/api/auth/signup', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const pass = String(req.body?.password || '');
  if (name.length < 2) return res.status(400).json({ error: 'Введите имя (от 2 символов).' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Введите корректную почту.' });
  if (pass.length < 6) return res.status(400).json({ error: 'Пароль — минимум 6 символов.' });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'Такая почта уже зарегистрирована. Войдите.' });
  const u = { id: uid(), email, name, pass: hashPassword(pass), level: 'A2', goal: 5, created_at: now() };
  const session = db.transaction(() => {
    db.prepare('INSERT INTO users (id,email,name,pass,level,goal,created_at) VALUES (@id,@email,@name,@pass,@level,@goal,@created_at)').run(u);
    return issue(u, deviceInfo(req));
  })();
  res.json(session);
});

// POST /api/auth/signin (алиас /api/auth/login): новая сессия, прежние не трогаются.
const signin = (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!u || !checkPassword(String(req.body?.password || ''), u.pass)) return res.status(401).json({ error: 'Неверная почта или пароль.' });
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?').run(u.id, Date.now());
  res.json(issue(u, deviceInfo(req)));
};
app.post('/api/auth/signin', signin);
app.post('/api/auth/login', signin);

// POST /api/auth/signout (алиас /api/auth/logout): удаляется ТОЛЬКО текущая сессия.
const signout = (req, res) => {
  db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').run(req.sessionId, req.user.id);
  res.json({ ok: true, sessionId: req.sessionId });
};
app.post('/api/auth/signout', auth, signout);
app.post('/api/auth/logout', auth, signout);

// Список активных сессий текущего пользователя (без токенов).
app.get('/api/auth/sessions', auth, (req, res) => {
  const rows = db.prepare('SELECT id, device_info, created_at, expires_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC').all(req.user.id, Date.now());
  res.json(rows.map((r) => ({ id: r.id, deviceInfo: r.device_info, createdAt: r.created_at, expiresAt: r.expires_at, current: r.id === req.sessionId })));
});

app.post('/api/auth/reset', (req, res) => {
  res.status(501).json({ error: 'Сброс пароля пока не подключён. Письмо не отправлено.' });
});
app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));
app.patch('/api/me', auth, (req, res) => {
  const b = req.body || {};
  const name = b.name !== undefined ? String(b.name).trim().slice(0, 60) : req.user.name;
  const level = b.level !== undefined ? String(b.level) : req.user.level;
  const goal = b.dailyGoal !== undefined ? Math.min(100, Math.max(1, Number(b.dailyGoal) || 5)) : req.user.goal;
  db.prepare('UPDATE users SET name = ?, level = ?, goal = ? WHERE id = ?').run(name || 'Ученик', level, goal, req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
});
app.get('/api/bookings', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY scheduled_at DESC').all(req.user.id).map(withEvents));
});
app.post('/api/bookings', auth, (req, res) => {
  const b = normalize(req.body || {});
  if (b.topic.length < 2) return res.status(400).json({ error: 'Укажите тему встречи.' });
  if (!JSON.parse(b.client)?.name) return res.status(400).json({ error: 'Укажите имя клиента.' });
  const candidate = req.body?.id;
  const id = typeof candidate === 'string' && /^local-[a-z0-9-]{10,100}$/.test(candidate) ? candidate : uid();
  const existing = getBooking(id, req.user.id);
  if (existing) return res.json(existing);
  if (db.prepare('SELECT id FROM bookings WHERE id = ?').get(id)) return res.status(409).json({ error: 'Конфликт ID заявки.' });
  db.transaction(() => {
    db.prepare(`INSERT INTO bookings (id,user_id,topic,level,status,priority,seats,notes,client,address,geo,photos,scheduled_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, req.user.id, b.topic, b.level, b.status, b.priority, b.seats, b.notes, b.client, b.address, b.geo, b.photos, b.scheduled_at, b.created_at, b.updated_at);
    addEvent(id, b.status, 'Заявка создана', b.created_at);
  })();
  res.json(getBooking(id, req.user.id));
});
app.patch('/api/bookings/:id', auth, (req, res) => {
  const cur = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!cur) return res.status(404).json({ error: 'Заявка не найдена.' });
  const p = req.body || {};
  const b = normalize({
    topic: p.topic ?? cur.topic, level: p.level ?? cur.level, status: p.status ?? cur.status,
    priority: p.priority ?? cur.priority, seats: p.seats ?? cur.seats, notes: p.notes ?? cur.notes,
    client: p.client ?? j(cur.client, {}), address: p.address ?? j(cur.address, {}),
    geo: p.geo ?? j(cur.geo, {}), photos: p.photos ?? j(cur.photos, []),
    scheduledAt: p.scheduledAt ?? cur.scheduled_at, createdAt: cur.created_at,
  });
  if (b.topic.length < 2 || !JSON.parse(b.client)?.name) return res.status(400).json({ error: 'Укажите тему и имя клиента.' });
  db.transaction(() => {
    db.prepare(`UPDATE bookings SET topic=?,level=?,status=?,priority=?,seats=?,notes=?,client=?,address=?,geo=?,photos=?,scheduled_at=?,updated_at=? WHERE id=?`)
    .run(b.topic, b.level, b.status, b.priority, b.seats, b.notes, b.client, b.address, b.geo, b.photos, b.scheduled_at, b.updated_at, cur.id);
    if (b.status !== cur.status) addEvent(cur.id, b.status, 'Статус изменён');
  })();
  res.json(getBooking(cur.id, req.user.id));
});
app.post('/api/bookings/:id/status', auth, (req, res) => {
  const status = String(req.body?.status || '');
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Недопустимый статус.' });
  const cur = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!cur) return res.status(404).json({ error: 'Заявка не найдена.' });
  if (cur.status === status) return res.json(getBooking(cur.id, req.user.id));
  const t = now();
  db.transaction(() => {
    db.prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?').run(status, t, cur.id);
    addEvent(cur.id, status, String(req.body?.comment || 'Статус изменён'), t);
  })();
  res.json(getBooking(cur.id, req.user.id));
});
app.delete('/api/bookings/:id', auth, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true, id: req.params.id });
});
app.post('/api/bookings/seed', auth, (req, res) => {
  const list = Array.isArray(req.body?.items) ? req.body.items.slice(0, 60) : [];
  if (!list.length) return res.status(400).json({ error: 'Пустой список демо-данных.' });
  const existing = db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY scheduled_at DESC').all(req.user.id);
  if (existing.length) return res.json(existing.map(withEvents));
  const insert = db.prepare(`INSERT INTO bookings (id,user_id,topic,level,status,priority,seats,notes,client,address,geo,photos,scheduled_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  db.transaction((items) => {
    for (const item of items) {
      const b = normalize(item);
      const id = uid();
      insert.run(id, req.user.id, b.topic, b.level, b.status, b.priority, b.seats, b.notes, b.client, b.address, b.geo, b.photos, b.scheduled_at, b.created_at, b.updated_at);
      const history = Array.isArray(item.statusHistory) && item.statusHistory.length ? item.statusHistory : [{ status: b.status, at: b.created_at, comment: 'Заявка создана' }];
      history.forEach((h) => addEvent(id, h.status, h.comment, h.at));
    }
  })(list);
  res.json(db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY scheduled_at DESC').all(req.user.id).map(withEvents));
});
app.get('/api/words', auth, (req, res) => {
  res.json(db.prepare('SELECT word,payload,created_at FROM words WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id)
    .map((r) => ({ word: r.word, payload: j(r.payload, {}), createdAt: r.created_at })));
});
app.post('/api/words', auth, (req, res) => {
  const word = String(req.body?.word || '').toLowerCase().trim();
  if (!word) return res.status(400).json({ error: 'Пустое слово.' });
  db.prepare('INSERT INTO words (user_id,word,payload,created_at) VALUES (?,?,?,?) ON CONFLICT(user_id,word) DO UPDATE SET payload = excluded.payload')
    .run(req.user.id, word, JSON.stringify(req.body?.payload || {}), now());
  res.json({ ok: true });
});
app.delete('/api/words/:word', auth, (req, res) => {
  db.prepare('DELETE FROM words WHERE user_id = ? AND word = ?').run(req.user.id, String(req.params.word).toLowerCase());
  res.json({ ok: true });
});
app.use((_req, res) => res.status(404).json({ error: 'Маршрут не найден.' }));
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Внутренняя ошибка сервера.' }); });
app.listen(PORT, '0.0.0.0', () => console.log(`club-api слушает 0.0.0.0:${PORT}, БД: ${DATA_DIR}/club.db`));