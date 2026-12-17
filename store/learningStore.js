/**
 * store/learningStore.js — прогресс обучения, цель, настройки, статистика.
 * Внешний стор с subscribe/useLearning — навигация и экраны обновляются сами.
 * Засеян правдоподобной историей за 6 дней; набор «Базовые слова» ещё не начат.
 */
import { useEffect, useState } from 'react';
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

let state = {
  goal: 5, language: 'ru', sound: true, reminders: true,
  words: seedWords(), activity: seedActivity(), sessions: seedSessions(),
};
let resetSnapshot = null;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => { try { fn(state); } catch (e) { /* один слушатель не роняет остальных */ } });
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function getState() { return state; }
export function useLearning() {
  const [value, setValue] = useState(state);
  useEffect(() => {
    const un = subscribe(setValue);
    setValue(state);
    return un;
  }, []);
  return value;
}

/* ------------------------------- действия ------------------------------- */
export function setGoal(goal) { state = { ...state, goal }; emit(); }
export function setLanguage(language) { state = { ...state, language }; emit(); }
export function setSound(sound) { state = { ...state, sound }; emit(); }
export function setReminders(reminders) { state = { ...state, reminders }; emit(); }

export function recordAnswer(wordId, remembered) {
  const key = dateKey();
  state = {
    ...state,
    words: { ...state.words, [wordId]: remembered ? 'completed' : 'in_progress' },
    activity: { ...state.activity, [key]: (state.activity[key] || 0) + 1 },
  };
  emit();
}
export function completeSession(session) {
  state = { ...state, sessions: [...state.sessions, { ...session, date: Date.now() }] };
  emit();
}
export function resetProgress() {
  resetSnapshot = { words: state.words, activity: state.activity, sessions: state.sessions };
  state = { ...state, words: {}, activity: { [dateKey()]: 0 }, sessions: [] };
  emit();
}
export function undoReset() {
  if (!resetSnapshot) return;
  state = { ...state, ...resetSnapshot };
  resetSnapshot = null;
  emit();
}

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