const { FALLBACK_WORDS } = require('./fallbackWords');

const TOPICS = [
  'daily life', 'education', 'technology', 'travel', 'work',
  'food', 'nature', 'communication', 'science', 'health'
];

const LEVELS = {
  easy:   { min: 3, max: 6, syllables: 2, count: 5 },
  medium: { min: 5, max: 10, syllables: 3, count: 10 },
  hard:   { min: 7, max: 20, syllables: 99, count: 15 }
};

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

async function getJson(url, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function suitable(candidate, level) {
  const word = String(candidate.word || '');
  const syllables = Number(candidate.numSyllables || 0);
  return /^[a-z]+$/i.test(word) &&
    word.length >= level.min &&
    word.length <= level.max &&
    (!syllables || syllables <= level.syllables);
}

async function details(word) {
  const entries = await getJson(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
    6500
  );
  const entry = Array.isArray(entries) ? entries[0] : null;
  if (!entry || !Array.isArray(entry.meanings)) return null;

  const meaning = entry.meanings.find((item) => item.definitions?.length);
  const definition = meaning?.definitions?.[0];
  if (!definition?.definition) return null;

  let ru = '';
  try {
    const translated = await getJson(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en%7Cru`,
      3500
    );
    const value = translated?.responseData?.translatedText || '';
    if (/[а-яё]/i.test(value) && value.length < 160) ru = value;
  } catch {
    // Перевод необязателен: английское определение всё равно будет показано.
  }

  return {
    id: `random-${word.toLowerCase()}`,
    en: word,
    ipa: entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || '',
    ru,
    ex: definition.example || '',
    definition: definition.definition,
    partOfSpeech: meaning?.partOfSpeech || '',
    audio: entry.phonetics?.find((p) => p.audio)?.audio || ''
  };
}

async function mapLimit(list, limit, worker) {
  let cursor = 0;
  const output = [];
  const runners = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (cursor < list.length) {
      const index = cursor++;
      try {
        const value = await worker(list[index]);
        if (value) output.push(value);
      } catch {
        // Ошибка одного слова не отменяет всю подборку.
      }
    }
  });
  await Promise.all(runners);
  return output;
}

function getFallbackWords(config, count, exclude = []) {
  const excluded = new Set(exclude.map((word) => String(word).toLowerCase()));
  return shuffle(FALLBACK_WORDS.filter((item) =>
    item.en.length >= config.min &&
    item.en.length <= config.max &&
    !excluded.has(item.en.toLowerCase())
  )).slice(0, count);
}

async function randomCardsHandler(req, res) {
  const difficulty = String(req.query.level || 'easy').toLowerCase();
  const config = LEVELS[difficulty];
  if (!config) {
    return res.status(400).json({ error: 'Уровень должен быть easy, medium или hard.' });
  }

  const requested = Number(req.query.count);
  const count = Number.isFinite(requested)
    ? Math.max(1, Math.min(15, Math.floor(requested)))
    : config.count;

  const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
  let onlineWords = [];
  let onlineError = '';

  // Источник 1: Datamuse — подбор кандидатов по теме.
  // Источник 2: Free Dictionary API — определения, IPA и примеры.
  // Источник 3: MyMemory — необязательный перевод на русский.
  // Резерв: локальный словарь server/fallbackWords.js, без внешнего интернета.
  try {
    const candidates = await getJson(
      `https://api.datamuse.com/words?topics=${encodeURIComponent(topic)}&md=s&max=500`,
      8000
    );

    const selected = shuffle(
      (Array.isArray(candidates) ? candidates : []).filter((item) => suitable(item, config))
    ).slice(0, Math.min(count, 15));

    if (selected.length) {
      onlineWords = await mapLimit(selected, 8, (item) => details(item.word));
    }
  } catch (error) {
    onlineError = error?.message || 'Внешний источник недоступен';
    console.warn('[random-cards] внешний словарь недоступен:', onlineError);
  }

  const uniqueOnline = [...new Map(
    onlineWords.map((word) => [word.en.toLowerCase(), word])
  ).values()].slice(0, count);

  const missing = Math.max(0, count - uniqueOnline.length);
  const fallback = missing
    ? getFallbackWords(config, missing, uniqueOnline.map((word) => word.en))
    : [];

  const words = [...uniqueOnline, ...fallback].slice(0, count);
  if (!words.length) {
    return res.status(503).json({
      error: 'Сейчас не удалось подготовить карточки. Проверьте подключение к серверу и повторите.'
    });
  }

  res.json({
    level: difficulty,
    requested: count,
    returned: words.length,
    topic,
    source: uniqueOnline.length && fallback.length
      ? 'mixed'
      : uniqueOnline.length ? 'external' : 'local-fallback',
    words
  });
}

module.exports = { randomCardsHandler };