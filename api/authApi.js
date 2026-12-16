/**
 * api/authApi.js — слой данных для авторизации.
 *
 * Реализация локальная и детерминированная: без сети, работает всегда,
 * поэтому вход не может «сломаться» из-за недоступного сервера.
 *
 * Точка подключения бэкенда: заменить тела signInRequest / requestResetRequest
 * на fetch(...), сохранив формат ответа { ok, user? , error? } — стор,
 * экраны и навигация при этом не меняются.
 */

const LATENCY = { signIn: 500, reset: 600 };

const ACCOUNTS = [
  {
    id: 'u-001',
    login: 'student',
    email: 'student@example.com',
    password: 'study2026',
    name: 'Алекс',
    stats: { streakDays: 7, cardsToday: 18, cardsTotal: 412 },
  },
];

export const DEMO_CREDENTIALS = { login: 'student', password: 'study2026' };

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function toPublicUser(account) {
  return {
    id: account.id,
    login: account.login,
    email: account.email,
    name: account.name,
    stats: { ...account.stats },
  };
}

export async function signInRequest({ login, password }) {
  await wait(LATENCY.signIn);
  const key = normalize(login);
  const pass = String(password || '');

  if (!key || !pass) {
    return { ok: false, error: 'Введите логин и пароль.' };
  }

  const account = ACCOUNTS.find(
    (a) => normalize(a.login) === key || normalize(a.email) === key
  );

  if (!account || account.password !== pass) {
    return { ok: false, error: 'Неверный логин или пароль. Попробуйте ещё раз.' };
  }

  return { ok: true, user: toPublicUser(account) };
}

export async function requestResetRequest(login) {
  await wait(LATENCY.reset);
  /* Приватность: не раскрываем, зарегистрирован ли такой аккаунт. */
  return { ok: true, login: normalize(login) };
}

export default { signInRequest, requestResetRequest, DEMO_CREDENTIALS };