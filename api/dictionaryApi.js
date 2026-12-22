/**
 * api/dictionaryApi.js — реальные запросы (fetch) к внешним API.
 * Единый формат ответа { ok, data?, error? } — как в authApi и domainApi.
 *  1) Datamuse       — подсказки по префиксу
 *  2) Free Dictionary — фонетика, значения, примеры, аудио
 *  3) MyMemory       — перевод en→ru (бонус, его ошибка не ломает результат)
 *
 * Особенности MyMemory, которые здесь обработаны:
 *  - HTML-сущности в тексте (&apos; и подобные), иногда двойное кодирование;
 *  - перевод ТРАНСЛИТОМ ЗАГЛАВНЫМИ вместо кириллицы;
 *  - служебные предупреждения вместо перевода (лимит, неверная пара языков).
 */
import { API } from '../constants/api';

/* =============================== транспорт =============================== */

async function request(url, { timeoutMs = API.timeoutMs } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (!res.ok) {
      const err = new Error(json?.title || json?.message || `Ошибка сервера (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return json;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Сервер не ответил вовремя. Проверьте сеть.');
    if (e.status) throw e;
    throw new Error('Нет соединения с интернетом.');
  } finally {
    clearTimeout(timer);
  }
}

/* ============================ утилиты текста ============================= */

const ENTITIES = {
  apos: "'", quot: '"', amp: '&', lt: '<', gt: '>', nbsp: ' ',
  laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', deg: '°', middot: '·',
};

function safeChar(code) {
  return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

/** Декодирование HTML-сущностей. Два прохода — на случай &amp;apos; */
function decodeHtml(value) {
  let out = String(value ?? '');
  for (let pass = 0; pass < 2; pass++) {
    out = out
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => safeChar(Number(d)))
      .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole);
  }
  return out;
}

/** ALL CAPS → обычный вид («СОЗНАНИЯ СПУТАННОСТЬ» → «Сознания спутанность») */
function tidyCase(text) {
  const t = String(text || '').trim();
  if (t.length > 3 && !/[a-zа-яё]/.test(t)) {
    const lower = t.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return t;
}

/* -------------------- восстановление кириллицы из транслита -------------------- */
/**
 * MyMemory иногда отдаёт «SOZNANIIA SPUTANNOST'» вместо «сознания спутанность».
 * Правила отсортированы: сначала многобуквенные сочетания, потом одиночные.
 * Апостроф в такой записи — мягкий знак.
 * Это эвристика: применяется ТОЛЬКО к строке, целиком набранной заглавной латиницей.
 */
const TRANSLIT_RULES = [
  ['shch', 'щ'], ['sch', 'щ'], ['zh', 'ж'], ['sh', 'ш'], ['ch', 'ч'], ['kh', 'х'],
  ['ts', 'ц'], ['tz', 'ц'], ['yu', 'ю'], ['iu', 'ю'], ['ju', 'ю'],
  ['ya', 'я'], ['ia', 'я'], ['ja', 'я'], ['yo', 'ё'], ['io', 'ё'], ['jo', 'ё'],
  ['ye', 'е'], ['ie', 'е'], ['je', 'е'], ['iy', 'ий'], ['ey', 'ей'],
  ['ay', 'ай'], ['oy', 'ой'], ['uy', 'уй'], ['yi', 'и'],
  ['a', 'а'], ['b', 'б'], ['v', 'в'], ['w', 'в'], ['g', 'г'], ['d', 'д'], ['e', 'е'],
  ['z', 'з'], ['i', 'и'], ['j', 'й'], ['k', 'к'], ['l', 'л'], ['m', 'м'], ['n', 'н'],
  ['o', 'о'], ['p', 'п'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'], ['f', 'ф'],
  ['h', 'х'], ['c', 'ц'], ['x', 'х'], ['y', 'ы'], ['q', 'к'],
  ["'", 'ь'], ['’', 'ь'], ['`', 'ь'], ['"', 'ъ'],
];

function looksLikeTranslit(text) {
  const t = String(text || '').trim();
  if (!t || /[а-яё]/i.test(t)) return false;      // кириллица уже есть
  const letters = t.replace(/[^a-z]/gi, '');
  if (letters.length < 3) return false;
  const upper = letters.replace(/[^A-Z]/g, '').length;
  return upper / letters.length > 0.8;            // почти всё заглавными
}

function translitToCyrillic(text) {
  const src = String(text).toLowerCase();
  let out = '';
  let i = 0;
  while (i < src.length) {
    const rule = TRANSLIT_RULES.find(([lat]) => src.startsWith(lat, i));
    if (rule) { out += rule[1]; i += rule[0].length; }
    else { out += src[i]; i += 1; }
  }
  return tidyCase(out);
}

/**
 * Выбор лучшего перевода из ответа MyMemory.
 * Приоритет: кириллица из matches → восстановление транслита → скрыть строку.
 */
function pickTranslation(json, sourceWord) {
  const junk = /MYMEMORY|QUERY LENGTH|INVALID|NO QUERY|LIMIT EXCEEDED|DEPRECATED|PLEASE USE/i;

  const usable = (value) => {
    const t = decodeHtml(value).replace(/\s+/g, ' ').trim();
    if (!t || junk.test(t)) return '';
    if (t.toLowerCase() === String(sourceWord).toLowerCase()) return ''; // не перевод
    if (t.length > 160) return '';
    return t;
  };

  const candidates = [];
  const main = usable(json?.responseData?.translatedText);
  if (main) candidates.push({ text: main, score: Number(json?.responseData?.match) || 0.5 });

  (Array.isArray(json?.matches) ? json.matches : []).forEach((m) => {
    const t = usable(m?.translation);
    if (!t) return;
    const match = Number(m?.match) || 0;
    const quality = Number(m?.quality) || 0;
    candidates.push({ text: t, score: match + quality / 200 });
  });

  if (!candidates.length) return '';
  candidates.sort((a, b) => b.score - a.score);

  // 1) настоящая кириллица — самый надёжный вариант
  const cyrillic = candidates.find((c) => /[а-яё]/i.test(c.text));
  if (cyrillic) return tidyCase(cyrillic.text);

  // 2) транслит заглавными — пробуем вернуть кириллицу
  const best = candidates[0];
  if (looksLikeTranslit(best.text)) {
    const restored = translitToCyrillic(best.text);
    if (/[а-яё]/.test(restored)) return restored;
  }

  // 3) латиница в нижнем регистре — это не перевод, не показываем
  return '';
}

/* ============================ нормализация слова ========================== */

function https(u) { return typeof u === 'string' && u.startsWith('//') ? `https:${u}` : u; }

function normalizeWord(entries, word) {
  const list = Array.isArray(entries) ? entries : [];
  const phonetics = [];
  const meanings = [];
  let phonetic = '';

  list.forEach((entry) => {
    if (!phonetic && entry.phonetic) phonetic = entry.phonetic;
    (entry.phonetics || []).forEach((p) => {
      if (p?.text || p?.audio) phonetics.push({ text: decodeHtml(p.text) || '', audio: https(p.audio) || '' });
    });
    (entry.meanings || []).forEach((m) => {
      meanings.push({
        partOfSpeech: m.partOfSpeech || '',
        synonyms: (m.synonyms || []).slice(0, 6).map(decodeHtml),
        antonyms: (m.antonyms || []).slice(0, 6).map(decodeHtml),
        definitions: (m.definitions || []).slice(0, 4).map((d) => ({
          definition: decodeHtml(d.definition),
          example: decodeHtml(d.example),
        })),
      });
    });
  });

  if (!phonetic) phonetic = phonetics.find((p) => p.text)?.text || '';

  return {
    word: (list[0]?.word || word).toLowerCase(),
    phonetic: decodeHtml(phonetic),
    audio: phonetics.find((p) => p.audio)?.audio || '',
    phonetics: phonetics.slice(0, 6),
    meanings,
    sourceUrls: list.flatMap((e) => e.sourceUrls || []).slice(0, 3),
    fetchedAt: Date.now(),
  };
}

/* ================================= запросы ================================ */

export async function fetchSuggestionsRequest(query) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return { ok: true, data: [] };
  try {
    const json = await request(`${API.suggest}?sp=${encodeURIComponent(q)}*&max=12`);
    return { ok: true, data: (Array.isArray(json) ? json : []).map((x) => x.word).filter(Boolean) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function fetchWordRequest(word) {
  const w = String(word || '').trim().toLowerCase();
  if (!w) return { ok: false, error: 'Введите слово.' };
  try {
    const json = await request(`${API.dictionary}/${encodeURIComponent(w)}`);
    const data = normalizeWord(json, w);
    if (!data.meanings.length) return { ok: false, error: `Для «${w}» нет определений.` };

    /* Перевод — бонус: его ошибка или лимит не ломают основной результат */
    let translation = '';
    try {
      const t = await request(
        `${API.translate}?q=${encodeURIComponent(w)}&langpair=${encodeURIComponent('en|ru')}&mt=1`,
        { timeoutMs: 5000 }
      );
      translation = pickTranslation(t, w);
    } catch { /* перевод необязателен */ }

    return { ok: true, data: { ...data, translation } };
  } catch (e) {
    if (e.status === 404) return { ok: false, error: `Слово «${w}» не найдено в словаре.` };
    return { ok: false, error: e.message };
  }
}

export default { fetchSuggestionsRequest, fetchWordRequest };