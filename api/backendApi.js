import { request, setToken, isNetworkError as netCheck } from '../lib/apiClient';
export const isNetworkError = netCheck;
export async function signUpRequest({ name, email, password }) {
  const r = await request('/api/auth/signup', { method: 'POST', body: { name, email, password }, auth: false });
  if (r.ok) {
    if (!r.data?.token || !r.data?.user?.id) return { ok: false, error: 'Неверный ответ сервера.' };
    try { await setToken(r.data.token); } catch (e) {
      await setToken(null).catch(() => {});
      return { ok: false, error: `Не удалось сохранить токен на устройстве. ${e?.message || ''}`.trim() };
    }
  }
  return r;
}
export async function signInRequest({ email, password }) {
  const r = await request('/api/auth/signin', { method: 'POST', body: { email, password }, auth: false });
  if (r.ok) {
    if (!r.data?.token || !r.data?.user?.id) return { ok: false, error: 'Неверный ответ сервера.' };
    try { await setToken(r.data.token); } catch (e) {
      await setToken(null).catch(() => {});
      return { ok: false, error: `Не удалось сохранить токен на устройстве. ${e?.message || ''}`.trim() };
    }
  }
  return r;
}
export async function signOutRequest() {
  // 1) Запрос выхода с ТЕКУЩИМ токеном: сервер удалит только эту сессию.
  const r = await request('/api/auth/signout', { method: 'POST' });
  // 2) Только после запроса очищаем токен на данном устройстве.
  await setToken(null).catch(() => {});
  return r;
}
export const resetPasswordRequest = (email) => request('/api/auth/reset', { method: 'POST', body: { email }, auth: false });
export const fetchProfileRequest = () => request('/api/me');
export const updateProfileRequest = (patch) => request('/api/me', { method: 'PATCH', body: patch });
export const fetchSessionsRequest = () => request('/api/auth/sessions');
export const fetchBookingsRequest = () => request('/api/bookings');
export const createBookingRequest = (payload) => request('/api/bookings', { method: 'POST', body: payload });
export const updateBookingRequest = (id, patch) => request(`/api/bookings/${id}`, { method: 'PATCH', body: patch });
export const setBookingStatusRequest = (id, status, comment = '') => request(`/api/bookings/${id}/status`, { method: 'POST', body: { status, comment } });
export const deleteBookingRequest = (id) => request(`/api/bookings/${id}`, { method: 'DELETE' });
export const seedBookingsRequest = (items) => request('/api/bookings/seed', { method: 'POST', body: { items }, timeoutMs: 25000 });
export const fetchSavedWordsRequest = () => request('/api/words');
export const saveWordRequest = (word, payload = {}) => request('/api/words', { method: 'POST', body: { word, payload } });
export const unsaveWordRequest = (word) => request(`/api/words/${encodeURIComponent(word)}`, { method: 'DELETE' });