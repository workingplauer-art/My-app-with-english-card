import * as Speech from 'expo-speech';

export function canSpeak() {
  return typeof Speech.speak === 'function';
}

export async function stopSpeaking() {
  try {
    await Speech.stop();
    return true;
  } catch (error) {
    console.warn('Speech stop error:', error);
    return false;
  }
}

export async function speak(text, lang = 'en-US', onError) {
  const phrase = String(text ?? '').trim();

  if (!phrase || !canSpeak()) {
    return false;
  }

  try {
    // Останавливаем предыдущее произношение.
    await Speech.stop();

    Speech.speak(phrase, {
      language: lang || 'en-US',
      rate: 0.88,
      pitch: 1.0,
      volume: 1.0,

      onError: (error) => {
        console.warn('Speech error:', error);

        if (typeof onError === 'function') {
          onError(error);
        }
      }
    });

    return true;

  } catch (error) {
    console.warn('Cannot start speech:', error);

    if (typeof onError === 'function') {
      onError(error);
    }

    return false;
  }
}