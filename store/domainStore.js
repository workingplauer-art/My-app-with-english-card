/**
 * store/domainStore.js — доменное хранилище (заявки на разговорный клуб).
 * Zustand + persist: items пишутся в AsyncStorage и переживают перезапуск.
 * CRUD-экшены асинхронные, с имитацией сети (api/domainApi).
 * Офлайн-first: при первом запуске список засеивается моками,
 * дальше источник истины — сохранённые данные.
 *
 * Вложенные объекты (client, address, geo) при update передавай целиком.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchBookingsRequest, createBookingRequest, updateBookingRequest, deleteBookingRequest,
} from '../api/domainApi';

export const useDomainStore = create(
  persist(
    (set, get) => ({
      items: [],
      loading: false,
      loaded: false,
      error: null,
      hydrated: false,

      /* R — загрузка списка (задержка сети только при первом засеве) */
      load: async () => {
        const { loading, items } = get();
        if (loading) return;
        if (items.length) { set({ loaded: true }); return; } // офлайн-данные уже есть
        set({ loading: true, error: null });
        const res = await fetchBookingsRequest();
        if (!res.ok) { set({ loading: false, error: res.error || 'Не удалось загрузить заявки.' }); return; }
        set({ items: res.data, loading: false, loaded: true });
      },

      /* C — добавление */
      add: async (payload) => {
        set({ error: null });
        const res = await createBookingRequest(payload);
        if (!res.ok) { set({ error: res.error }); return res; }
        set((s) => ({ items: [res.data, ...s.items] }));
        return res;
      },

      /* U — обновление полей (+ запись в историю статусов) */
      update: async (id, patch) => {
        const prev = get().items.find((x) => x.id === id);
        if (!prev) return { ok: false, error: 'Заявка не найдена.' };
        set({ error: null });
        const res = await updateBookingRequest(id, patch);
        if (!res.ok) { set({ error: res.error }); return res; }
        const changedStatus = patch?.status && patch.status !== prev.status;
        const updated = {
          ...prev,
          ...res.data,
          statusHistory: changedStatus
            ? [...prev.statusHistory, { status: patch.status, at: res.data.updatedAt, comment: 'Статус изменён в приложении' }]
            : prev.statusHistory,
        };
        set((s) => ({ items: s.items.map((x) => (x.id === id ? updated : x)) }));
        return { ok: true, data: updated };
      },

      /* D — удаление */
      remove: async (id) => {
        set({ error: null });
        const res = await deleteBookingRequest(id);
        if (!res.ok) { set({ error: res.error }); return res; }
        set((s) => ({ items: s.items.filter((x) => x.id !== id) }));
        return res;
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'domain-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items, loaded: s.loaded }),
      onRehydrateStorage: () => () => {
        useDomainStore.setState({ hydrated: true });
      },
    }
  )
);

/* ---------- функциональный API в стиле остальных сторов ---------- */
export const useDomain = () => useDomainStore();
export const loadBookings = () => useDomainStore.getState().load();
export const addBooking = (payload) => useDomainStore.getState().add(payload);
export const updateBooking = (id, patch) => useDomainStore.getState().update(id, patch);
export const deleteBooking = (id) => useDomainStore.getState().remove(id);
export function getBooking(s, id) { return s.items.find((x) => x.id === id) || null; }

export default { loadBookings, addBooking, updateBooking, deleteBooking };