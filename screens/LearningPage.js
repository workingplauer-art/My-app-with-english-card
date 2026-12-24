import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet,
  Text, View, Animated, Easing, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import AppModal from '../components/ui/AppModal';
import { useLearning, recordAnswer } from '../store/learningStore';
import { recordLearningAnswerRequest } from '../api/randomCardsApi';
import { getSet, getTranslation, getExampleTranslation } from '../data/sets';
import { speak } from '../utils/speech';
import { colors } from '../constants/colors';

const NATIVE = Platform.OS !== 'web';

export default function LearningPage({ navigation, route }) {
  const store = useLearning();
  const dynamicWords = Array.isArray(route.params?.dynamicWords)
    ? route.params.dynamicWords : [];
  const selectedSet = route.params?.setId ? getSet(route.params.setId) : null;
  const sourceWords = dynamicWords.length ? dynamicWords : (selectedSet?.words || []);
  const onlyIds = Array.isArray(route.params?.onlyIds) ? route.params.onlyIds : null;
  const words = onlyIds
    ? sourceWords.filter((item) => onlyIds.includes(item.id))
    : sourceWords;
  const isDynamic = dynamicWords.length > 0;
  const difficulty = ['easy', 'medium', 'hard'].includes(route.params?.difficulty)
    ? route.params.difficulty : 'easy';
  const title = route.params?.setTitle || selectedSet?.title || 'Тренировка';

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exitVisible, setExitVisible] = useState(false);
  const [speechNote, setSpeechNote] = useState(false);
  const [rememberedCount, setRememberedCount] = useState(0);
  const [forgotCount, setForgotCount] = useState(0);
  const [rememberedIds, setRememberedIds] = useState([]);
  const [forgotIds, setForgotIds] = useState([]);
  const lock = useRef(false);
  const fade = useRef(new Animated.Value(1)).current;
  const word = words[index];

  useEffect(() => {
    lock.current = false;
  }, [index, flipped]);

useEffect(() => {
  let active = true;

  setSpeechNote(false);

  if (store.sound && word?.en) {
    speak(word.en, 'en-US', () => {
      if (active) setSpeechNote(true);
    }).then((started) => {
      if (!started && active) {
        setSpeechNote(true);
      }
    });
  }

  return () => {
    active = false;
  };
}, [index, store.sound, word?.en]);

  const pulse = () => {
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: NATIVE
    }).start();
  };

  const finishTraining = (lastRemembered) => {
    if (!isDynamic && selectedSet) {
      const finalRememberedIds = lastRemembered
        ? [...rememberedIds, word.id] : rememberedIds;
      const finalForgotIds = lastRemembered
        ? forgotIds : [...forgotIds, word.id];

      navigation.replace('Results', {
        setId: selectedSet.id,
        rememberedIds: finalRememberedIds,
        forgotIds: finalForgotIds,
        total: words.length,
        repeat: Boolean(onlyIds)
      });
      return;
    }

    const finalRemembered = rememberedCount + (lastRemembered ? 1 : 0);
    const finalForgot = forgotCount + (lastRemembered ? 0 : 1);
    Alert.alert(
      'Тренировка завершена',
      `Помню: ${finalRemembered}\nНе помню: ${finalForgot}\nОтветы сохранены на сервере.`,
      [{ text: 'Готово', onPress: () => navigation.popToTop() }]
    );
  };

  const answer = async (remembered) => {
    if (lock.current || saving || !word) return;
    lock.current = true;
    setSaving(true);

    try {
      const result = await recordLearningAnswerRequest(word.en, difficulty, remembered);
      if (!result.ok) {
        lock.current = false;
        Alert.alert(
          'Не удалось сохранить ответ',
          result.error || 'Проверьте соединение и повторите.'
        );
        return;
      }

      // Локальный прогресс меняется только после подтверждения сервера.
      recordAnswer(word.id, remembered);
      if (remembered) {
        setRememberedCount((value) => value + 1);
        setRememberedIds((value) => [...value, word.id]);
      } else {
        setForgotCount((value) => value + 1);
        setForgotIds((value) => [...value, word.id]);
      }

      if (index + 1 < words.length) {
        setFlipped(false);
        setIndex((value) => value + 1);
        pulse();
      } else {
        finishTraining(remembered);
      }
    } catch (error) {
      lock.current = false;
      Alert.alert('Ошибка', error?.message || 'Не удалось сохранить ответ.');
    } finally {
      setSaving(false);
    }
  };

  const requestExit = () => {
    if (index === 0 && !flipped) navigation.goBack();
    else setExitVisible(true);
  };

  if (!words.length) {
    return (
      <SafeAreaView style={s.empty}>
        <Text style={s.emptyText}>
          Карточки не найдены. Вернитесь назад и выберите другой набор или уровень.
        </Text>
        <AppButton title="Назад" onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  const translation = word?.ru || word?.definition || getTranslation(word, store.language)
    || 'Перевод пока недоступен';
  const exampleTranslation = word?.exRu || word?.exEs
    ? getExampleTranslation(word, store.language)
    : '';
  const progress = Math.round(((index + 1) / words.length) * 100);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.container}>
      <View style={s.header}>
        <Pressable onPress={requestExit} hitSlop={12} style={{ padding: 5 }}>
          <Ionicons name="chevron-back" size={26} color={colors.PRIMARY} />
        </Pressable>
        <Text style={s.headerTitle}>Тренировка</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <AppCard style={{ padding: 14 }}>
          <View style={s.progressRow}>
            <Text style={s.progressTitle}>{title}</Text>
            <Text style={s.progressCount}>{index + 1} / {words.length}</Text>
          </View>
          <View style={s.bar}>
            <View style={[s.fill, { width: `${progress}%` }]} />
          </View>
        </AppCard>

        <AppCard style={s.flashcard}>
          <Animated.View style={{
            alignItems: 'center',
            width: '100%',
            opacity: fade,
            transform: [{
              translateY: fade.interpolate({
                inputRange: [0, 1], outputRange: [8, 0]
              })
            }]
          }}>
            {!flipped ? (
              <>
                <Text style={s.kicker}>АНГЛИЙСКОЕ СЛОВО</Text>
                <Text style={s.term}>{word.en}</Text>
                {!!word.ipa && <Text style={s.ipa}>{word.ipa}</Text>}
                <AppButton
                  title="Послушать"
                  variant="secondary"
                  size="sm"
                  leftIcon="volume-high-outline"
                  style={{ marginTop: 20 }}
                  onPress={async () => {
  setSpeechNote(false);

  const started = await speak(
    word.en,
    'en-US',
    () => setSpeechNote(true)
  );

  if (!started) {
    setSpeechNote(true);
  }
}}
                />
                {speechNote && (
                  <Text style={s.note}>
                    Озвучка может быть недоступна на этом устройстве.
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text style={s.kicker}>ПЕРЕВОД / ЗНАЧЕНИЕ</Text>
                <Text style={s.translation}>{translation}</Text>
                {!!word.definition && !!word.ru && (
                  <Text style={s.definition}>{word.definition}</Text>
                )}
                {!!word.ex && <Text style={s.example}>{word.ex}</Text>}
                {!!exampleTranslation && (
                  <Text style={s.exampleTranslation}>{exampleTranslation}</Text>
                )}
                {!!word.partOfSpeech && <Text style={s.ipa}>{word.partOfSpeech}</Text>}
              </>
            )}
          </Animated.View>
        </AppCard>

        {!flipped ? (
          <AppButton
            title="Показать перевод"
            size="lg"
            onPress={() => { setFlipped(true); pulse(); }}
            style={{ marginTop: 16 }}
          />
        ) : (
          <View style={s.answerRow}>
            <AppButton
              title="Не помню"
              size="lg"
              variant="outline"
              leftIcon="close"
              style={{ flex: 1 }}
              disabled={saving}
              onPress={() => answer(false)}
            />
            <AppButton
              title="Помню"
              size="lg"
              leftIcon="checkmark"
              style={{ flex: 1 }}
              disabled={saving}
              onPress={() => answer(true)}
            />
          </View>
        )}
        {saving && <ActivityIndicator style={{ marginTop: 14 }} color={colors.PRIMARY} />}
      </ScrollView>

      <AppModal
        visible={exitVisible}
        onClose={() => setExitVisible(false)}
        title="Прервать тренировку?"
        message="Уже отправленные ответы останутся в статистике. Неотвеченные карточки не учитываются."
        icon="alert-circle"
        iconColor={colors.ERROR}
        iconBg={colors.CORAL_SOFT}
        actions={[
          { title: 'Продолжить', variant: 'outline' },
          { title: 'Выйти', variant: 'danger', onPress: () => navigation.goBack() }
        ]}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  empty: { flex: 1, backgroundColor: colors.BACKGROUND, justifyContent: 'center', padding: 24, gap: 16 },
  emptyText: { color: colors.TEXT, textAlign: 'center', fontSize: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.PRIMARY },
  content: { padding: 20, paddingBottom: 30 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  progressTitle: { fontSize: 14, fontWeight: '600', color: colors.TEXT },
  progressCount: { fontSize: 14, fontWeight: '700', color: colors.PRIMARY },
  bar: { height: 6, borderRadius: 6, backgroundColor: colors.BORDER, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.PRIMARY, borderRadius: 6 },
  flashcard: { minHeight: 340, alignItems: 'center', justifyContent: 'center', paddingVertical: 32, marginTop: 16 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: colors.PRIMARY },
  term: { fontSize: 42, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 18, textAlign: 'center' },
  translation: { fontSize: 30, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 18, textAlign: 'center' },
  definition: { fontSize: 15, lineHeight: 22, color: colors.TEXT, marginTop: 16, textAlign: 'center' },
  ipa: { fontSize: 15, color: colors.TEXT_MUTED, marginTop: 10, textAlign: 'center' },
  example: { fontSize: 15, color: colors.TEXT, marginTop: 20, textAlign: 'center' },
  exampleTranslation: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 7, textAlign: 'center' },
  note: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 10 },
  answerRow: { flexDirection: 'row', gap: 12, marginTop: 16 }
});