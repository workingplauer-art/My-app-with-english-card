/**
 * constants/api.js — внешние API (День 6). Все без ключей, по HTTPS.
 * При желании переопределяются через .env (EXPO_PUBLIC_*), Expo подхватывает сам.
 */
export const API = {
  dictionary: process.env.EXPO_PUBLIC_DICTIONARY_API || 'https://api.dictionaryapi.dev/api/v2/entries/en',
  suggest: process.env.EXPO_PUBLIC_SUGGEST_API || 'https://api.datamuse.com/words',
  translate: process.env.EXPO_PUBLIC_TRANSLATE_API || 'https://api.mymemory.translated.net/get',
  timeoutMs: 8000,
  cacheTtlMs: 24 * 60 * 60 * 1000, // сутки
};
export default API;