import { request } from '../lib/apiClient';

export async function fetchRandomCardsRequest(level = 'easy') {
  if (!['easy', 'medium', 'hard'].includes(level)) {
    return { ok: false, error: 'Неизвестная сложность.' };
  }

  const result = await request(
    `/api/cards/random?level=${encodeURIComponent(level)}`,
    { method: 'GET', timeoutMs: 30000 }
  );

  if (!result.ok) return result;
  if (!Array.isArray(result.data?.words)) {
    return { ok: false, error: 'Сервер вернул некорректный список слов.' };
  }
  return result;
}

export function recordLearningAnswerRequest(word, difficulty, remembered) {
  return request('/api/learning/events', {
    method: 'POST',
    body: {
      word: String(word || ''),
      difficulty,
      remembered: remembered === true
    }
  });
}

export function fetchLearningStatsRequest() {
  return request('/api/learning/stats');
}