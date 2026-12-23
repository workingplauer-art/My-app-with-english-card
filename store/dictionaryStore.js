
import { Alert } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchSuggestionsRequest, fetchWordRequest } from '../api/dictionaryApi';
import { fetchSavedWordsRequest, saveWordRequest, unsaveWordRequest } from '../api/backendApi';
import { API } from '../constants/api';

let generation = 0;
let savingWord = false;
export const useDictionaryStore = create(
  persist(
    (set, get) => ({
      owner: null, query: '', suggestions: [], suggesting: false, status: 'idle', error: null, currentWord: '', fromCache: false, cache: {}, saved: [], recent: [], syncedAt: null,
      suggest: async (query) => {
        const gen = generation;
        const q = String(query || '').trim(); set({ query });
        if (q.length < 2) { set({ suggestions: [], suggesting: false }); return; }
        set({ suggesting: true }); const res = await fetchSuggestionsRequest(q);
        if (gen !== generation || get().query.trim() !== q) return;
        set({ suggestions: res.ok ? res.data : [], suggesting: false });
      },
      loadWord: async (word, { force = false } = {}) => {
        const gen = generation;
        const w = String(word || '').trim().toLowerCase(); if (!w) return { ok: false, error: 'Введите слово.' };
        const cached = get().cache[w]; const fresh = cached && Date.now() - cached.fetchedAt < API.cacheTtlMs;
        if (fresh && !force) { set({ currentWord: w, status: 'success', error: null, fromCache: true }); return { ok: true, data: cached, fromCache: true }; }
        set({ currentWord: w, status: 'loading', error: null, fromCache: false });
        const res = await fetchWordRequest(w);
        if (gen !== generation || get().currentWord !== w) return { ok: false, error: 'Запрос устарел.' };
        if (!res.ok) { if (cached) { set({ status: 'success', error: null, fromCache: true }); return { ok: true, data: cached, fromCache: true }; } set({ status: 'error', error: res.error }); return res; }
        set((s) => ({ status: 'success', error: null, fromCache: false, cache: { ...s.cache, [w]: res.data }, recent: [w, ...s.recent.filter((x) => x !== w)].slice(0, 12) }));
        return res;
      },
      refresh: (word) => get().loadWord(word, { force: true }),
      toggleSaved: async (word) => {
        const w = String(word || '').trim().toLowerCase();
        if (!w || !get().owner || savingWord) return { ok: false, error: 'Подождите завершения сохранения.' };
        const gen = generation;
        savingWord = true;
        const has = get().saved.includes(w);
        const res = has ? await unsaveWordRequest(w) : await saveWordRequest(w, get().cache[w] || {});
        if (gen !== generation) return { ok: false, error: 'Сессия изменена.' };
        savingWord = false;
        if (res.ok) set((s) => ({ saved: has ? s.saved.filter((x) => x !== w) : [w, ...s.saved], error: null }));
        else { set({ error: res.error }); Alert.alert('Словарь', res.error); }
        return res;
      },
      syncSaved: async () => {
        if (!get().owner || savingWord) return { ok: false, error: 'Синхронизация недоступна.' };
        const gen = generation;
        savingWord = true;
        const res = await fetchSavedWordsRequest();
        if (gen !== generation) return { ok: false, error: 'Сессия изменена.' };
        savingWord = false;
        if (!res.ok) { set({ error: res.error }); return res; }
        const remote = res.data.map((r) => r.word);
        const cache = { ...get().cache };
        res.data.forEach((r) => { if (r.payload?.meanings && !cache[r.word]) cache[r.word] = r.payload; });
        set({ saved: remote, cache, syncedAt: Date.now(), error: null });
        return { ok: true, data: remote };
      },
      setOwner: (id) => {
        if (get().owner !== id) { get().clearSaved(); set({ owner: id }); }
      },
      clearSaved: () => {
        generation++;
        savingWord = false;
        set({ owner: null, saved: [], recent: [], syncedAt: null, query: '', suggestions: [], currentWord: '', status: 'idle', suggesting: false, error: null });
      },
      clearError: () => set({ status: 'idle', error: null }),
    }),
    {
      name: 'dictionary-store-v3', version: 1, storage: createJSONStorage(() => AsyncStorage), skipHydration: true,
      partialize: (s) => ({ owner: s.owner, cache: s.cache, saved: s.saved, recent: s.recent }),
      migrate: (state) => state,
    }
  )
);

export const useDictionary = () => useDictionaryStore();
export const suggestWords = (q) => useDictionaryStore.getState().suggest(q);
export const loadWord = (w, o) => useDictionaryStore.getState().loadWord(w, o);
export const refreshWord = (w) => useDictionaryStore.getState().refresh(w);
export const toggleSavedWord = (w) => useDictionaryStore.getState().toggleSaved(w);
export const syncSavedWords = () => useDictionaryStore.getState().syncSaved();
export function getWordData(s, word) { return s.cache[String(word || '').toLowerCase()] || null; }
export function isSaved(s, word) { return s.saved.includes(String(word || '').toLowerCase()); }
export default { suggestWords, loadWord, refreshWord, toggleSavedWord, syncSavedWords };
