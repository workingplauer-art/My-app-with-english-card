/**
 * api/dictionaryApi.js — реальные запросы (fetch) к внешним API.
 * Единый формат ответа { ok, data?, error? } — как в authApi и domainApi.
 *  1) Datamuse      — подсказки по префиксу
 *  2) Free Dictionary — фонетика, значения, примеры, аудио
 *  3) MyMemory      — перевод en→ru (бонус, его ошибка не ломает результат)
 */
import { API } from '../constants/api';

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

function https(u) { return typeof u === 'string' && u.startsWith('//') ? `https:${u}` : u; }

function normalizeWord(entries, word) {
  const list = Array.isArray(entries) ? entries : [];
  const phonetics = [];
  const meanings = [];
  let phonetic = '';

  list.forEach((entry) => {
    if (!phonetic && entry.phonetic) phonetic = entry.phonetic;
    (entry.phonetics || []).forEach((p) => {
      if (p?.text || p?.audio) phonetics.push({ text: p.text || '', audio: https(p.audio) || '' });
    });
    (entry.meanings || []).forEach((m) => {
      meanings.push({
        partOfSpeech: m.partOfSpeech || '',
        synonyms: (m.synonyms || []).slice(0, 6),
        antonyms: (m.antonyms || []).slice(0, 6),
        definitions: (m.definitions || []).slice(0, 4).map((d) => ({
          definition: d.definition || '',
          example: d.example || '',
        })),
      });
    });
  });

  if (!phonetic) phonetic = phonetics.find((p) => p.text)?.text || '';
  return {
    word: (list[0]?.word || word).toLowerCase(),
    phonetic,
    audio: phonetics.find((p) => p.audio)?.audio || '',
    phonetics: phonetics.slice(0, 6),
    meanings,
    sourceUrls: list.flatMap((e) => e.sourceUrls || []).slice(0, 3),
    fetchedAt: Date.now(),
  };
}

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

    let translation = '';
    try {
      const t = await request(
        `${API.translate}?q=${encodeURIComponent(w)}&langpair=${encodeURIComponent('en|ru')}`,
        { timeoutMs: 5000 }
      );
      const txt = t?.responseData?.translatedText;
      if (typeof txt === 'string' && txt && !/MYMEMORY|QUERY LENGTH|INVALID/i.test(txt)) translation = txt;
    } catch { /* перевод необязателен */ }

    return { ok: true, data: { ...data, translation } };
  } catch (e) {
    if (e.status === 404) return { ok: false, error: `Слово «${w}» не найдено в словаре.` };
    return { ok: false, error: e.message };
  }
}

export default { fetchSuggestionsRequest, fetchWordRequest };