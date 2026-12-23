
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadToken, setToken, getToken, setUnauthorizedHandler } from '../lib/apiClient';
import * as api from '../api/backendApi';
import { useDomainStore } from './domainStore';
import { useDictionaryStore } from './dictionaryStore';

export const DEMO_CREDENTIALS = { login: 'demo@lexica.app', password: 'demo123456' };
let bootPromise;
let checking = false;
let signingOut = false;
const busyResult = { ok: false, error: 'Подождите завершения текущего действия.' };
function wipe() {
  useDomainStore.getState().clearAll();
  useDictionaryStore.getState().clearSaved();
}
function prepareUser(user) {
  useDomainStore.getState().setOwner(user.id);
  useDictionaryStore.getState().setOwner(user.id);
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null, initialized: false, busy: false, error: null, notice: null, lastEmail: '',
      init: () => {
        if (bootPromise) return bootPromise;
        bootPromise = (async () => {
          setUnauthorizedHandler((message) => {
            if (signingOut) return;
            wipe();
            set({ user: null, busy: false, error: message, notice: null });
          });
          try {
            await Promise.all([useDomainStore.persist.rehydrate(), useDictionaryStore.persist.rehydrate()]);
            const token = await loadToken();
            if (token) {
              const r = await api.fetchProfileRequest();
              if (r.ok && r.data?.user?.id) {
                prepareUser(r.data.user);
                set({ user: r.data.user });
              } else if (getToken()) {
                // Не считаем отсутствие интернета доказательством отзыва токена.
                set({ error: r.error || 'Не удалось проверить сессию. Войдите снова.' });
              }
            } else wipe();
          } catch {
            set({ error: 'Не удалось восстановить сессию. Войдите снова.' });
          } finally { set({ initialized: true }); }
        })();
        return bootPromise;
      },
      checkSession: async () => {
        if (checking || !get().user || !getToken()) return;
        checking = true;
        try { await api.fetchProfileRequest(); }
        finally { checking = false; }
      },
      signIn: async ({ email, password }) => {
        if (get().busy) return busyResult;
        set({ busy: true, error: null, notice: null });
        const r = await api.signInRequest({ email, password });
        if (!r.ok) { set({ busy: false, error: r.error }); return r; }
        prepareUser(r.data.user);
        set({ user: r.data.user, busy: false, lastEmail: r.data.user.email });
        return r;
      },
      signUp: async ({ name, email, password }) => {
        if (get().busy) return busyResult;
        set({ busy: true, error: null, notice: null });
        const r = await api.signUpRequest({ name, email, password });
        if (!r.ok) { set({ busy: false, error: r.error }); return r; }
        prepareUser(r.data.user);
        set({ user: r.data.user, busy: false, lastEmail: r.data.user.email });
        return r;
      },
      demoSignIn: async () => {
        if (get().busy) return busyResult;
        set({ busy: true, error: null, notice: null });
        const creds = { email: DEMO_CREDENTIALS.login, password: DEMO_CREDENTIALS.password };
        let r = await api.signInRequest(creds);
        if (!r.ok && r.status === 401) {
          r = await api.signUpRequest({ name: 'Алекс', ...creds });
          if (r.status === 409) r = await api.signInRequest(creds);
        }
        if (!r.ok) { set({ busy: false, error: r.error }); return r; }
        prepareUser(r.data.user);
        set({ user: r.data.user, busy: false, lastEmail: creds.email });
        // Демо-заявки можно загрузить кнопкой во вкладке Клуб.
        return r;
      },
      resetPassword: async (email) => {
        if (get().busy) return busyResult;
        set({ busy: true, error: null, notice: null });
        const r = await api.resetPasswordRequest(email);
        set({ busy: false, notice: r.ok ? 'Запрос принят.' : null, error: r.ok ? null : r.error });
        return r;
      },
      updateProfile: async (patch) => {
        if (get().busy) return busyResult;
        const token = getToken();
        set({ busy: true, error: null });
        const r = await api.updateProfileRequest(patch);
        if (token !== getToken()) return r;
        if (r.ok) set({ user: r.data.user, busy: false });
        else set({ busy: false, error: r.error });
        return r;
      },
      signOut: async () => {
        if (get().busy) return busyResult;
        set({ busy: true });
        // Не допускаем параллельного входа, пока запрос выхода выполняется.
        signingOut = true;
        const r = await api.signOutRequest();
        signingOut = false;
        await setToken(null).catch(() => {});
        wipe();
        set({ user: null, busy: false, error: null, notice: r.ok ? null : 'Выход выполнен на устройстве. Сервер не подтвердил отзыв сессии.' });
        return { ok: true };
      },
      clearError: () => set({ error: null, notice: null }),
    }),
    { name: 'auth-store-v3', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: (s) => ({ lastEmail: s.lastEmail }) }
  )
);

export const useAuth = () => useAuthStore();
export const getState = useAuthStore.getState;
export const initAuth = () => useAuthStore.getState().init();
export const signIn = (c) => useAuthStore.getState().signIn(c);
export const signUp = (c) => useAuthStore.getState().signUp(c);
export const signOut = () => useAuthStore.getState().signOut();
export const requestReset = (e) => useAuthStore.getState().resetPassword(e);
export default { signIn, signUp, signOut, requestReset, getState };
