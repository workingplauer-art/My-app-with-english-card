/**
 * Озвучка слов. На web работает через SpeechSynthesis из коробки.
 * На native вернёт false — UI покажет подсказку (см. рекомендацию про expo-speech).
 */
export function canSpeak() {
  return typeof globalThis !== 'undefined' && !!globalThis.speechSynthesis;
}
export function speak(text, lang = 'en-US') {
  if (!canSpeak()) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.95;
    globalThis.speechSynthesis.cancel();
    globalThis.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}