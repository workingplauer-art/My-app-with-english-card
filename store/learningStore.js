import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SETS } from '../data/sets';

const DAY = 86400000;

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export const useLearningStore = create(
  persist(
    (set, get) => ({
      goal: 5,
      language: 'ru',
      sound: true,
      reminders: true,
      words: {},
      activity: {},
      sessions: [],

      setGoal: (goal) => set({ goal }),
      setLanguage: (language) => set({ language }),
      setSound: (sound) => set({ sound }),
      setReminders: (reminders) => set({ reminders }),

      // Вызывается только после успешного сохранения реального ответа на сервере.
      recordAnswer: (wordId, remembered) => {
        const key = dateKey();
        set((state) => ({
          words: {
            ...state.words,
            [wordId]: remembered ? 'completed' : 'in_progress'
          },
          activity: {
            ...state.activity,
            [key]: (state.activity[key] || 0) + 1
          }
        }));
      },

      completeSession: (session) =>
        set((state) => ({
          sessions: [...state.sessions, { ...session, date: Date.now() }]
        })),

      resetProgress: () => set({ words: {}, activity: {}, sessions: [] }),
      undoReset: () => {}
    }),
    {
      name: 'learning-store',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // Не переносим старые демонстрационные числа в новую статистику.
      migrate: (persisted) => ({
        ...persisted,
        words: {},
        activity: {},
        sessions: []
      }),
      partialize: (state) => ({
        goal: state.goal,
        language: state.language,
        sound: state.sound,
        reminders: state.reminders,
        words: state.words,
        activity: state.activity,
        sessions: state.sessions
      })
    }
  )
);

export const useLearning = () => useLearningStore();
export const getState = useLearningStore.getState;
export const subscribe = useLearningStore.subscribe;

export function setGoal(value) { useLearningStore.getState().setGoal(value); }
export function setLanguage(value) { useLearningStore.getState().setLanguage(value); }
export function setSound(value) { useLearningStore.getState().setSound(value); }
export function setReminders(value) { useLearningStore.getState().setReminders(value); }
export function recordAnswer(id, remembered) { useLearningStore.getState().recordAnswer(id, remembered); }
export function completeSession(session) { useLearningStore.getState().completeSession(session); }
export function resetProgress() { useLearningStore.getState().resetProgress(); }
export function undoReset() { useLearningStore.getState().undoReset(); }

export function getSetProgress(state, setId) {
  const set = SETS.find((item) => item.id === setId);
  if (!set) return { studied: 0, total: 0 };
  return {
    studied: set.words.filter((word) => state.words[word.id] === 'completed').length,
    total: set.words.length
  };
}

export function getTodayCount(state) {
  return state.activity[dateKey()] || 0;
}

export function getWeek(state) {
  const names = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * DAY);
    result.push({
      key: dateKey(date),
      label: names[date.getDay()],
      value: state.activity[dateKey(date)] || 0,
      isToday: i === 0
    });
  }
  return result;
}

export function getStreak(state) {
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const count = state.activity[dateKey(new Date(Date.now() - i * DAY))] || 0;
    if (count > 0) streak++;
    else if (i !== 0) break;
  }
  return streak;
}

export function getRuns(state) {
  return state.sessions.filter((session) => !session.repeat).length;
}