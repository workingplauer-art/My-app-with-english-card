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
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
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
      6000
    );
    const value = translated?.responseData?.translatedText || '';
    if (/[а-яё]/i.test(value) && value.length < 160) ru = value;
  } catch {
    // Перевод необязателен. Определение на английском остаётся доступным.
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
        // Пропускаем одно слово, если внешний словарь его не знает.
      }
    }
  });
  await Promise.all(runners);
  return output;
}

async function randomCardsHandler(req, res) {
  try {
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
    const candidates = await getJson(
      `https://api.datamuse.com/words?topics=${encodeURIComponent(topic)}&md=s&max=500`
    );

    const selected = shuffle(
      (Array.isArray(candidates) ? candidates : []).filter((item) => suitable(item, config))
    ).slice(0, Math.min(count * 3, 45));

    if (!selected.length) {
      return res.status(502).json({ error: 'Слова не найдены. Попробуйте ещё раз.' });
    }

    const resolved = await mapLimit(selected, 5, (item) => details(item.word));
    const unique = [...new Map(resolved.map((word) => [word.en.toLowerCase(), word])).values()]
      .slice(0, count);

    if (!unique.length) {
      return res.status(502).json({ error: 'Словарь временно не вернул определения.' });
    }

    res.json({
      level: difficulty,
      requested: count,
      returned: unique.length,
      topic,
      words: unique
    });
  } catch (error) {
    console.error('[random-cards]', error.message);
    res.status(502).json({
      error: 'Не удалось получить слова из внешнего словаря. Проверьте подключение и повторите.'
    });
  }
}

module.exports = { randomCardsHandler };