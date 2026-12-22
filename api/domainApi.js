/**
 * api/domainApi.js — имитация сервера для заявок клуба.
 * Бэкенд подключается заменой тел функций на fetch(...) с тем же форматом.
 * Источник истины — domainStore (persist); API отвечает за задержку,
 * валидацию и формирование ответа.
 */
import { MOCK_BOOKINGS, BOOKING_STATUSES, PRIORITIES } from '../data/mockData';

const LATENCY = { list: 700, create: 450, update: 400, remove: 350 };

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function clone(v) { return JSON.parse(JSON.stringify(v)); }

export async function fetchBookingsRequest() {
  await wait(LATENCY.list);
  return { ok: true, data: clone(MOCK_BOOKINGS) };
}

export async function createBookingRequest(payload) {
  await wait(LATENCY.create);
  const name = String(payload?.client?.name || '').trim();
  const topic = String(payload?.topic || '').trim();
  if (!name) return { ok: false, error: 'Укажите имя клиента.' };
  if (!topic) return { ok: false, error: 'Укажите тему встречи.' };

  const now = new Date().toISOString();
  const data = {
    id: `bk-${Date.now().toString(36)}`,
    topic,
    level: payload.level || 'A2',
    client: {
      name,
      phone: payload.client?.phone || '',
      email: payload.client?.email || '',
      telegram: payload.client?.telegram || '',
    },
    address: payload.address || { city: '', street: '', venue: '' },
    geo: payload.geo || { lat: 0, lng: 0 },
    status: 'new',
    statusHistory: [{ status: 'new', at: now, comment: 'Заявка создана' }],
    priority: PRIORITIES.includes(payload.priority) ? payload.priority : 'normal',
    photos: payload.photos || [],
    seats: payload.seats || 4,
    notes: payload.notes || '',
    scheduledAt: payload.scheduledAt || now,
    createdAt: now,
    updatedAt: now,
  };
  return { ok: true, data };
}

export async function updateBookingRequest(id, patch) {
  await wait(LATENCY.update);
  if (!id) return { ok: false, error: 'Не передан id заявки.' };
  if (patch?.status && !BOOKING_STATUSES.includes(patch.status)) return { ok: false, error: 'Недопустимый статус.' };
  if (patch?.priority && !PRIORITIES.includes(patch.priority)) return { ok: false, error: 'Недопустимый приоритет.' };
  return { ok: true, data: { ...clone(patch || {}), id, updatedAt: new Date().toISOString() } };
}

export async function deleteBookingRequest(id) {
  await wait(LATENCY.remove);
  if (!id) return { ok: false, error: 'Не передан id заявки.' };
  return { ok: true, id };
}

export default { fetchBookingsRequest, createBookingRequest, updateBookingRequest, deleteBookingRequest };