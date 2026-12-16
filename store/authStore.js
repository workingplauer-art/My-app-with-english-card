/**
 * store/authStore.js — состояние сессии поверх api/authApi.
 *
 *   signIn({ login, password })  -> Promise<{ ok, user?, error? }>
 *   startSession(user, remember) -> включает сессию (навигация переключится сама)
 *   signOut()                    -> выход
 *   requestReset(login)          -> запрос письма сброса
 *   getState() / subscribe(fn) / useAuth()
 *
 * «Запомнить меня»: при выходе с remember=true сохраняется lastLogin,
 * и LoginPage подставляет логин при следующем открытии.
 * Файл-маркер «just for zip work.txt.txt» в store/ можно удалить.
 */
import { useEffect, useState } from 'react';
import { signInRequest, requestResetRequest, DEMO_CREDENTIALS } from '../api/authApi';

export { DEMO_CREDENTIALS };

let state = { user: null, remember: true, lastLogin: '' };
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch (e) {
      /* один слушатель не должен ронять остальных */
    }
  });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getState() {
  return state;
}

export function useAuth() {
  const [value, setValue] = useState(state);
  useEffect(() => {
    const unsubscribe = subscribe(setValue);
    setValue(state);
    return unsubscribe;
  }, []);
  return value;
}

export async function signIn(credentials) {
  return signInRequest(credentials);
}

export async function requestReset(login) {
  return requestResetRequest(login);
}

export function startSession(user, remember) {
  if (!user) return;
  state = { user, remember: !!remember, lastLogin: user.login || '' };
  emit();
}

export function signOut() {
  if (!state.user) return;
  state = {
    user: null,
    remember: state.remember,
    lastLogin: state.remember ? state.lastLogin : '',
  };
  emit();
}

export default { signIn, startSession, signOut, requestReset, getState, subscribe };