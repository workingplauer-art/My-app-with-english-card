
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '../api/backendApi';
import { MOCK_BOOKINGS } from '../data/mockData';

const UNDO_MS = 6000;
let undoTimer = null;
let generation = 0;
const tempId = () => `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)}`;
const nowIso = () => new Date().toISOString();

function blankBooking(payload) {
  const t = nowIso();
  return {
    id: tempId(), topic: payload.topic || 'Новая встреча', level: payload.level || 'A2', status: 'new',
    priority: payload.priority || 'normal', seats: payload.seats || 4, notes: payload.notes || '',
    client: payload.client || { name: '', phone: '', email: '', telegram: '' },
    address: payload.address || { city: '', street: '', venue: '' }, geo: payload.geo || { lat: 0, lng: 0 },
    photos: payload.photos || [], statusHistory: [{ status: 'new', at: t, comment: 'Заявка создана' }],
    scheduledAt: payload.scheduledAt || t, createdAt: t, updatedAt: t, _pending: true,
  };
}

const stale = () => ({ ok: false, error: 'Сессия изменена.' });
const unavailable = () => ({ ok: false, error: 'Подождите завершения синхронизации.' });

export const useDomainStore = create(
  persist(
    (set, get) => {
      const locked = () => !get().owner || get().saving || get().loading || get().refreshing;
      const submit = async (op, items, data) => {
        set((s) => ({ items, queue: [...s.queue, op], error: null }));
        const r = await get().sync();
        if (!r.ok && !api.isNetworkError(r.error)) return r;
        return { ok: true, data, queued: get().queue.length > 0 };
      };
      return {
        owner: null, items: [], loading: false, refreshing: false, saving: false, error: null, online: true, lastSyncAt: null, queue: [], undo: null, seeded: false,
        query: '', statusFilter: 'all', priorityFilter: 'all', sort: 'date_desc',
        setQuery: (q) => set({ query: q }), setStatusFilter: (f) => set({ statusFilter: f }), setPriorityFilter: (f) => set({ priorityFilter: f }), setSort: (s) => set({ sort: s }),
        clearError: () => set({ error: null }), setOnline: (v) => set({ online: v }),
        clearAll: () => {
          generation++;
          if (undoTimer) clearTimeout(undoTimer);
          undoTimer = null;
          set({ owner: null, items: [], queue: [], undo: null, error: null, seeded: false, lastSyncAt: null, loading: false, refreshing: false, saving: false, online: true, query: '', statusFilter: 'all', priorityFilter: 'all', sort: 'date_desc' });
        },
        setOwner: (id) => {
          if (get().owner !== id) { get().clearAll(); set({ owner: id }); }
        },
        load: async ({ refresh = false } = {}) => {
          if (locked()) return unavailable();
          if (get().queue.length) return get().sync();
          const gen = generation;
          set(refresh ? { refreshing: true } : { loading: true });
          const r = await api.fetchBookingsRequest();
          if (gen !== generation) return stale();
          if (r.ok) set({ items: r.data, loading: false, refreshing: false, error: null, online: true, lastSyncAt: Date.now() });
          else set({ loading: false, refreshing: false, online: !api.isNetworkError(r.error), error: r.error });
          return r;
        },
        refresh: () => get().load({ refresh: true }),
        create: async (payload) => {
          if (locked()) return unavailable();
          const opt = blankBooking(payload);
          return submit({ type: 'create', payload: { ...payload, id: opt.id } }, [opt, ...get().items], opt);
        },
        update: async (id, patch) => {
          if (locked()) return unavailable();
          const prev = get().items.find((x) => x.id === id);
          if (!prev) return { ok: false, error: 'Не найдено.' };
          const opt = { ...prev, ...patch, updatedAt: nowIso() };
          return submit({ type: 'update', id, patch }, get().items.map((x) => x.id === id ? opt : x), opt);
        },
        changeStatus: async (id, status, comment = 'Статус изменён') => {
          if (locked()) return unavailable();
          const prev = get().items.find((x) => x.id === id);
          if (!prev) return { ok: false, error: 'Заявка не найдена.' };
          if (prev.status === status) return { ok: true, data: prev };
          const at = nowIso();
          const opt = { ...prev, status, updatedAt: at, statusHistory: [...(prev.statusHistory || []), { status, at, comment }] };
          return submit({ type: 'status', id, status, comment }, get().items.map((x) => x.id === id ? opt : x), opt);
        },
        remove: (id) => {
          if (locked() || get().undo) return unavailable();
          const index = get().items.findIndex((x) => x.id === id);
          if (index < 0) return { ok: false, error: 'Не найдено.' };
          const item = get().items[index];
          const op = { type: 'delete', id, notBefore: Date.now() + UNDO_MS };
          set((s) => ({ items: s.items.filter((x) => x.id !== id), undo: { item, index }, queue: [...s.queue, op] }));
          undoTimer = setTimeout(() => {
            undoTimer = null;
            set({ undo: null });
            get().sync();
          }, UNDO_MS);
          return { ok: true };
        },
        undoRemove: () => {
          const u = get().undo;
          if (!u) return;
          if (undoTimer) clearTimeout(undoTimer);
          undoTimer = null;
          set((s) => ({ items: [...s.items.slice(0, u.index), u.item, ...s.items.slice(u.index)], queue: s.queue.filter((q) => !(q.type === 'delete' && q.id === u.item.id)), undo: null }));
        },
        sync: async () => {
          if (locked()) return unavailable();
          if (!get().queue.length) return { ok: true, sent: 0 };
          const gen = generation;
          set({ saving: true, error: null });
          let sent = 0;
          while (get().queue.length) {
            const op = get().queue[0];
            if (op.notBefore > Date.now()) {
              set({ saving: false });
              // В том числе при перезапуске приложения во время Undo.
              if (!undoTimer) undoTimer = setTimeout(() => { undoTimer = null; get().sync(); }, Math.max(0, op.notBefore - Date.now()));
              return { ok: true, sent };
            }
            let r;
            if (op.type === 'create') r = await api.createBookingRequest(op.payload);
            else if (op.type === 'update') r = await api.updateBookingRequest(op.id, op.patch);
            else if (op.type === 'status') r = await api.setBookingStatusRequest(op.id, op.status, op.comment);
            else r = await api.deleteBookingRequest(op.id);
            if (gen !== generation) return stale();
            if (!r.ok) {
              // Уже успешно отправленные операции удалены; остальные не теряются.
              set({ saving: false, online: !api.isNetworkError(r.error), error: r.error });
              return { ...r, sent };
            }
            sent++;
            set((s) => ({ queue: s.queue.slice(1) }));
          }
          const r = await api.fetchBookingsRequest();
          if (gen !== generation) return stale();
          if (r.ok) set({ items: r.data, saving: false, online: true, lastSyncAt: Date.now(), error: null });
          else set({ saving: false, online: !api.isNetworkError(r.error), error: r.error });
          // Мутации уже подтверждены даже если последующий GET не удался.
          return { ok: true, sent };
        },
        discardQueue: async () => {
          if (locked()) return unavailable();
          if (undoTimer) clearTimeout(undoTimer);
          undoTimer = null;
          set({ queue: [], undo: null, items: [], error: null });
          return get().load({ refresh: true });
        },
        seedDemo: async () => {
          if (locked() || get().queue.length) return unavailable();
          const gen = generation;
          set({ saving: true, error: null });
          const r = await api.seedBookingsRequest(MOCK_BOOKINGS);
          if (gen !== generation) return stale();
          if (r.ok) set({ items: r.data, saving: false, seeded: true, online: true, lastSyncAt: Date.now() });
          else set({ saving: false, error: r.error, online: !api.isNetworkError(r.error) });
          return r;
        },
      };
    },
    {
      name: 'club-store-v2', version: 1, storage: createJSONStorage(() => AsyncStorage), skipHydration: true,
      partialize: (s) => ({ owner: s.owner, items: s.items, queue: s.queue, seeded: s.seeded, lastSyncAt: s.lastSyncAt, statusFilter: s.statusFilter, priorityFilter: s.priorityFilter, sort: s.sort }),
    }
  )
);

const PRIORITY_WEIGHT = { high: 3, normal: 2, low: 1 };
export function selectCounts(s) {
  const c = { all: s.items.length, new: 0, confirmed: 0, attended: 0, cancelled: 0 };
  s.items.forEach((b) => { if (c[b.status] !== undefined) c[b.status] += 1; }); return c;
}
export function selectVisible(s) {
  const q = s.query.trim().toLowerCase();
  const list = s.items.filter((b) => {
    if (s.statusFilter !== 'all' && b.status !== s.statusFilter) return false;
    if (s.priorityFilter !== 'all' && b.priority !== s.priorityFilter) return false;
    if (!q) return true;
    return [b.topic, b.client?.name, b.client?.email, b.client?.phone, b.address?.city, b.address?.venue, b.notes].filter(Boolean).join(' ').toLowerCase().includes(q);
  });
  const by = {
    date_desc: (a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt),
    date_asc: (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt),
    priority: (a, b) => (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0),
    name: (a, b) => String(a.client?.name || '').localeCompare(String(b.client?.name || ''), 'ru'),
  };
  return list.sort(by[s.sort] || by.date_desc);
}
export function getBooking(s, id) { return s.items.find((x) => x.id === id) || null; }

export const useDomain = () => useDomainStore();
export const loadBookings = (o) => useDomainStore.getState().load(o);
export const refreshBookings = () => useDomainStore.getState().refresh();
export const addBooking = (p) => useDomainStore.getState().create(p);
export const updateBooking = (id, p) => useDomainStore.getState().update(id, p);
export const deleteBooking = (id) => useDomainStore.getState().remove(id);
export const changeBookingStatus = (id, st, c) => useDomainStore.getState().changeStatus(id, st, c);
export const undoDeleteBooking = () => useDomainStore.getState().undoRemove();
export const syncBookings = () => useDomainStore.getState().sync();
export const seedDemoBookings = () => useDomainStore.getState().seedDemo();
export default { loadBookings, addBooking, updateBooking, deleteBooking };
