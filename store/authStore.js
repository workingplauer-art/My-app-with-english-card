/**
 * store/authStore.js — хранилище пользователя (профиль + сессия) на Zustand.
 * Persist: user / remember / lastLogin пишутся в AsyncStorage и
 * восстанавливаются при перезапуске — сессия работает офлайн.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signInRequest, requestResetRequest, DEMO_CREDENTIALS } from '../api/authApi';

export { DEMO_CREDENTIALS };

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      remember: true,
      lastLogin: '',
      hydrated: false, // восстановление с диска завершено (не персистится)

      startSession: (user, remember) => {
        if (!user) return;
        set({ user, remember: !!remember, lastLogin: user.login || '' });
      },

      signOut: () => {
        const { user, remember, lastLogin } = get();
        if (!user) return;
        set({ user: null, lastLogin: remember ? lastLogin : '' });
      },
    }),
    {
      name: 'auth-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ user: s.user, remember: s.remember, lastLogin: s.lastLogin }),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hydrated: true });
      },
    }
  )
);

/* ---------- совместимый API: сигнатуры как в старой версии ---------- */
export const useAuth = () => useAuthStore();
export const getState = useAuthStore.getState;
export const subscribe = useAuthStore.subscribe;

export async function signIn(credentials) {
  return signInRequest(credentials);
}
export async function requestReset(login) {
  return requestResetRequest(login);
}
export function startSession(user, remember) {
  useAuthStore.getState().startSession(user, remember);
}
export function signOut() {
  useAuthStore.getState().signOut();
}

export default { signIn, startSession, signOut, requestReset, getState, subscribe };