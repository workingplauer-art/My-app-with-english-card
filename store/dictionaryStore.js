/**
 * store/dictionaryStore.js — работа с внешним API (День 6).
 * Zustand + persist: кэш слов и «Мой словарь» переживают перезапуск,
 * поэтому уже загруженные слова открываются офлайн.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchSuggestionsRequest, fetchWordRequest } from '../api/dictionaryApi';
import { API } from '../constants/api';

export const useDictionaryStore = create(
  persist(
    (set, get) => ({
      query: '',
      suggestions: [],
      suggesting: false,
      status: 'idle',      // idle | loading | success | error
      error: null,
      currentWord: '',
      fromCache: false,
      cache: {},           // { hello: { ...data, fetchedAt } }
      saved: [],           // «Мой словарь»
      recent: [],          // последние запросы

      suggest: async (query) => {
        const q = String(query || '').trim();
        set({ query });
        if (q.length < 2) { set({ suggestions: [], suggesting: false }); return; }
        set({ suggesting: true });
        const res = await fetchSuggestionsRequest(q);
        if (get().query.trim() !== q) return; // ответ устарел
        set({ suggestions: res.ok ? res.data : [], suggesting: false });
      },

      loadWord: async (word, { force = false } = {}) => {
        const w = String(word || '').trim().toLowerCase();
        if (!w) return { ok: false, error: 'Введите слово.' };

        const cached = get().cache[w];
        const fresh = cached && Date.now() - cached.fetchedAt < API.cacheTtlMs;
        if (fresh && !force) {
          set({ currentWord: w, status: 'success', error: null, fromCache: true });
          return { ok: true, data: cached, fromCache: true };
        }

        set({ currentWord: w, status: 'loading', error: null, fromCache: false });
        const res = await fetchWordRequest(w);

        if (!res.ok) {
          if (cached) { // офлайн-фолбэк на уже скачанное
            set({ status: 'success', error: null, fromCache: true });
            return { ok: true, data: cached, fromCache: true, notice: res.error };
          }
          set({ status: 'error', error: res.error });
          return res;
        }

        set((s) => ({
          status: 'success', error: null, fromCache: false,
          cache: { ...s.cache, [w]: res.data },
          recent: [w, ...s.recent.filter((x) => x !== w)].slice(0, 12),
        }));
        return res;
      },

      refresh: (word) => get().loadWord(word, { force: true }),

      toggleSaved: (word) => {
        const w = String(word || '').toLowerCase();
        set((s) => ({
          saved: s.saved.includes(w) ? s.saved.filter((x) => x !== w) : [w, ...s.saved].slice(0, 100),
        }));
      },

      clearError: () => set({ status: 'idle', error: null }),
    }),
    {
      name: 'dictionary-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ cache: s.cache, saved: s.saved, recent: s.recent }),
    }
  )
);

/* функциональный API в стиле проекта */
export const useDictionary = () => useDictionaryStore();
export const suggestWords = (q) => useDictionaryStore.getState().suggest(q);
export const loadWord = (w, opts) => useDictionaryStore.getState().loadWord(w, opts);
export const refreshWord = (w) => useDictionaryStore.getState().refresh(w);
export const toggleSavedWord = (w) => useDictionaryStore.getState().toggleSaved(w);
export function getWordData(s, word) { return s.cache[String(word || '').toLowerCase()] || null; }
export function isSaved(s, word) { return s.saved.includes(String(word || '').toLowerCase()); }

export default { suggestWords, loadWord, refreshWord, toggleSavedWord };