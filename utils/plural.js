/** Русские склонения: plural(5,'слово','слова','слов') -> 'слов'. */
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
export const wordsLabel = (n) => `${n} ${plural(n, 'слово', 'слова', 'слов')}`;
export const cardsLabel = (n) => `${n} ${plural(n, 'карточка', 'карточки', 'карточек')}`;
export const setsLabel = (n) => `${n} ${plural(n, 'набор', 'набора', 'наборов')}`;