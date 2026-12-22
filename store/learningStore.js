/**
 * store/learningStore.js — прогресс обучения, цель, настройки, статистика.
 * Zustand + persist: всё пишется в AsyncStorage.
 * Первый запуск засеян правдоподобной историей за 6 дней;
 * «Базовые слова» ещё не начаты. Отмена сброса — только в текущей сессии.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SETS } from '../data/sets';

const DAY = 86400000;

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function seedActivity() {
  const a = {};
  const vals = [4, 6, 3, 8, 5, 7];
  for (let i = 6; i >= 1; i--) a[dateKey(new Date(Date.now() - i * DAY))] = vals[6 - i];
  a[dateKey()] = 0;
  return a;
}
function seedWords() {
  const words = {};
  ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 't1', 't2', 't3'].forEach((id) => { words[id] = 'completed'; });
  ['g7', 'g8'].forEach((id) => { words[id] = 'in_progress'; });
  return words;
}
function seedSessions() {
  return [
    { setId: 'greetings', total: 8, remembered: 6, forgot: 2, repeat: false, date: Date.now() - 3 * DAY },
    { setId: 'travel', total: 5, remembered: 3, forgot: 2, repeat: false, date: Date.now() - 2 * DAY },
    { setId: 'greetings', total: 6, remembered: 6, forgot: 0, repeat: false, date: Date.now() - 1 * DAY },
  ];
}

let resetSnapshot = null; // снимок для отмены сброса (в рамках сессии)

export const useLearningStore = create(
  persist(
    (set, get) => ({
      goal: 5,
      language: 'ru',
      sound: true,
      reminders: true,
      words: seedWords(),
      activity: seedActivity(),
      sessions: seedSessions(),

      setGoal: (goal) => set({ goal }),
      setLanguage: (language) => set({ language }),
      setSound: (sound) => set({ sound }),
      setReminders: (reminders) => set({ reminders }),

      recordAnswer: (wordId, remembered) => {
        const key = dateKey();
        set((s) => ({
          words: { ...s.words, [wordId]: remembered ? 'completed' : 'in_progress' },
          activity: { ...s.activity, [key]: (s.activity[key] || 0) + 1 },
        }));
      },

      completeSession: (session) =>
        set((s) => ({ sessions: [...s.sessions, { ...session, date: Date.now() }] })),

      resetProgress: () => {
        const s = get();
        resetSnapshot = { words: s.words, activity: s.activity, sessions: s.sessions };
        set({ words: {}, activity: { [dateKey()]: 0 }, sessions: [] });
      },

      undoReset: () => {
        if (!resetSnapshot) return;
        set({ ...resetSnapshot });
        resetSnapshot = null;
      },
    }),
    {
      name: 'learning-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        goal: s.goal, language: s.language, sound: s.sound, reminders: s.reminders,
        words: s.words, activity: s.activity, sessions: s.sessions,
      }),
    }
  )
);

/* ---------- совместимый API ---------- */
export const useLearning = () => useLearningStore();
export const getState = useLearningStore.getState;
export const subscribe = useLearningStore.subscribe;

export function setGoal(goal) { useLearningStore.getState().setGoal(goal); }
export function setLanguage(language) { useLearningStore.getState().setLanguage(language); }
export function setSound(sound) { useLearningStore.getState().setSound(sound); }
export function setReminders(reminders) { useLearningStore.getState().setReminders(reminders); }
export function recordAnswer(wordId, remembered) { useLearningStore.getState().recordAnswer(wordId, remembered); }
export function completeSession(session) { useLearningStore.getState().completeSession(session); }
export function resetProgress() { useLearningStore.getState().resetProgress(); }
export function undoReset() { useLearningStore.getState().undoReset(); }

/* ------------------------------ селекторы ------------------------------- */
export function getSetProgress(s, setId) {
  const set = SETS.find((x) => x.id === setId);
  if (!set) return { studied: 0, total: 0 };
  return { studied: set.words.filter((w) => s.words[w.id] === 'completed').length, total: set.words.length };
}
export function getTodayCount(s) { return s.activity[dateKey()] || 0; }
export function getWeek(s) {
  const names = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * DAY);
    out.push({ key: dateKey(d), label: names[d.getDay()], value: s.activity[dateKey(d)] || 0, isToday: i === 0 });
  }
  return out;
}
export function getStreak(s) {
  let n = 0;
  for (let i = 0; i < 365; i++) {
    const v = s.activity[dateKey(new Date(Date.now() - i * DAY))] || 0;
    if (v > 0) n++;
    else if (i === 0) continue; // сегодня ещё не занимались — серия не рвётся
    else break;
  }
  return n;
}
export function getRuns(s) { return s.sessions.filter((x) => !x.repeat).length; }