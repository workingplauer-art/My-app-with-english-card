import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const RAW = String(process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
export const API_URL = RAW;
export const isApiConfigured = /^https?:\/\/[^\s]+$/i.test(RAW);

const TOKEN_KEY = 'club.token';
const FALLBACK_KEY = 'club.token.fallback';
// Информация об устройстве для sessions.device_info (без новых зависимостей).
const DEVICE_INFO = `${Platform.OS} ${Platform.Version}`;

let token = null;
let onUnauthorized = null;
let writes = Promise.resolve();
let storageWarning = null;

export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
export const getToken = () => token;
export const getStorageWarning = () => storageWarning;

// Запись токена: основной источник — SecureStore (Android Keystore).
// Если Keystore сломан (частое на эмуляторе), в dev-режиме не блокируем работу:
// запасное хранение в AsyncStorage. В production — только SecureStore.
async function persistToken(value) {
  try {
    if (value) await SecureStore.setItemAsync(TOKEN_KEY, value);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
    storageWarning = null;
    await AsyncStorage.removeItem(FALLBACK_KEY).catch(() => {});
    await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
    return;
  } catch (e) {
    if (!__DEV__) throw new Error(`SecureStore недоступен: ${e?.message || e}`);
    storageWarning = 'Keystore устройства недоступен. Токен временно в AsyncStorage (только режим разработки).';
    console.warn('[storage] SecureStore недоступен, запасное хранение:', e?.message || e);
    if (value) await AsyncStorage.setItem(FALLBACK_KEY, value);
    else await AsyncStorage.removeItem(FALLBACK_KEY);
  }
}

export async function loadToken() {
  // 1) Основной источник — SecureStore.
  try {
    const secure = await SecureStore.getItemAsync(TOKEN_KEY);
    if (secure) {
      token = secure;
      await AsyncStorage.removeItem(FALLBACK_KEY).catch(() => {});
      await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
      return token;
    }
  } catch { /* Keystore может быть сломан — пробуем запасное хранилище */ }
  // 2) Запасное хранилище (dev-fallback).
  try {
    const fb = await AsyncStorage.getItem(FALLBACK_KEY);
    if (fb) { token = fb; return token; }
  } catch {}
  // 3) Миграция со старого ключа AsyncStorage (версии до дня 7).
  try {
    const old = await AsyncStorage.getItem(TOKEN_KEY);
    if (old) {
      token = old;
      await persistToken(old).catch(() => {});
      await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
      return token;
    }
  } catch {}
  token = null;
  return token;
}

export function setToken(value) {
  token = value || null;
  const next = token;
  writes = writes.catch(() => {}).then(() => persistToken(next));
  return writes;
}

export const isNetworkError = (message) => /сеть|соединени|не ответил|network|failed to fetch|timeout|abort/i.test(String(message || ''));

export async function request(path, { method = 'GET', body, timeoutMs = 12000, auth = true } = {}) {
  if (!isApiConfigured) return { ok: false, error: 'Укажите EXPO_PUBLIC_API_URL в .env.' };
  const sentToken = token;
  if (auth && !sentToken) return { ok: false, status: 401, error: 'Войдите в аккаунт.' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { Accept: 'application/json', 'X-Device-Info': DEVICE_INFO };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) headers.Authorization = `Bearer ${sentToken}`;
    const res = await fetch(`${RAW}${path}`, { method, headers, signal: controller.signal, body: body !== undefined ? JSON.stringify(body) : undefined });
    const raw = await res.text();
    let json;
    try { json = JSON.parse(raw); } catch { json = null; }
    // Ответ старого запроса не должен влиять на уже открытый другой аккаунт.
    if (auth && token !== sentToken) return { ok: false, stale: true, error: 'Сессия изменена.' };
    if (res.status === 401 && auth && path !== '/api/auth/signout' && path !== '/api/auth/logout') {
      const clearing = setToken(null);
      onUnauthorized?.(json?.error || 'Сессия завершена или истекла. Войдите снова.');
      await clearing.catch(() => {});
    }
    if (!res.ok) return { ok: false, error: json?.error || `Ошибка сервера (${res.status}).`, status: res.status };
    if (json === null) return { ok: false, error: 'Сервер вернул не JSON. Проверьте адрес API.' };
    return { ok: true, data: json };
  } catch (e) {
    if (auth && token !== sentToken) return { ok: false, stale: true, error: 'Сессия изменена.' };
    return { ok: false, error: e?.name === 'AbortError' ? 'Сервер не ответил вовремя.' : 'Нет соединения с сервером.' };
  } finally { clearTimeout(timer); }
}

export default { request, loadToken, setToken, isNetworkError };