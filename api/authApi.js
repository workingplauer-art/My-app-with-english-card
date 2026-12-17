/**
 * api/authApi.js — локальный детерминированный слой авторизации.
 * Бэкенд подключается заменой тел функций на fetch(...) с тем же форматом
 * ответа { ok, user?, error? } — стор и экраны не меняются.
 */
const LATENCY = { signIn: 500, reset: 600 };
const ACCOUNTS = [
  {
    id: 'u-001', login: 'student', email: 'student@example.com', password: 'study2026',
    name: 'Алекс', stats: { streakDays: 7, cardsToday: 18, cardsTotal: 412 },
  },
];
export const DEMO_CREDENTIALS = { login: 'student@example.com', password: 'study2026' };

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function normalize(value) { return String(value || '').trim().toLowerCase(); }
function toPublicUser(account) {
  return { id: account.id, login: account.login, email: account.email, name: account.name, stats: { ...account.stats } };
}

export async function signInRequest({ login, password }) {
  await wait(LATENCY.signIn);
  const key = normalize(login);
  const pass = String(password || '');
  if (!key || !pass) return { ok: false, error: 'Введите e-mail и пароль.' };
  const account = ACCOUNTS.find((a) => normalize(a.login) === key || normalize(a.email) === key);
  if (!account || account.password !== pass) {
    return { ok: false, error: 'Неверный e-mail или пароль. Попробуйте ещё раз.' };
  }
  return { ok: true, user: toPublicUser(account) };
}

export async function signUpRequest({ name, email, password }) {
  await wait(LATENCY.signIn);
  const nm = String(name || '').trim();
  const mail = normalize(email);
  const pass = String(password || '');
  if (!nm) return { ok: false, error: 'Введите имя.' };
  if (!/^\S+@\S+\.\S+$/.test(mail)) return { ok: false, error: 'Введите корректный e-mail.' };
  if (pass.length < 6) return { ok: false, error: 'Пароль — минимум 6 символов.' };
  if (ACCOUNTS.some((a) => normalize(a.email) === mail)) {
    return { ok: false, error: 'Аккаунт с таким e-mail уже существует. Войдите.' };
  }
  const account = {
    id: `u-${String(ACCOUNTS.length + 1).padStart(3, '0')}`,
    login: mail.split('@')[0], email: mail, password: pass, name: nm,
    stats: { streakDays: 0, cardsToday: 0, cardsTotal: 0 },
  };
  ACCOUNTS.push(account);
  return { ok: true, user: toPublicUser(account) };
}

export async function requestResetRequest(login) {
  await wait(LATENCY.reset);
  /* Приватность: не раскрываем, зарегистрирован ли такой аккаунт. */
  return { ok: true, login: normalize(login) };
}

export default { signInRequest, signUpRequest, requestResetRequest, DEMO_CREDENTIALS };