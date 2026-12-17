/**
 * Тренировка по скетчу: прогресс i/N, карточка (лицо: слово + транскрипция +
 * «Послушать»; оборот: перевод + пример), «Показать перевод», «Не помню» / «Помню».
 * Ответы пишутся в learningStore сразу; в конце — переход на «Итоги».
 * Выход посреди сессии — через подтверждение (AppModal).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import StatusBadge from '../components/ui/StatusBadge';
import AppModal from '../components/ui/AppModal';
import { getSet, SETS, getTranslation, getExampleTranslation } from '../data/sets';
import { useLearning, recordAnswer, completeSession } from '../store/learningStore';
import { speak } from '../utils/speech';
import { colors } from '../constants/colors';

const NATIVE = Platform.OS !== 'web';

export default function LearningPage({ navigation, route }) {
  const store = useLearning();
  const set = getSet(route.params?.setId) || SETS[0];
  const isRepeat = !!route.params?.onlyIds;
  const queue = useMemo(() => {
    const ids = route.params?.onlyIds;
    return ids ? set.words.filter((w) => ids.includes(w.id)) : set.words;
  }, []); // очередь фиксируется на старте сессии

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answers, setAnswers] = useState({ remembered: [], forgot: [] });
  const [exitVisible, setExitVisible] = useState(false);
  const [speechNote, setSpeechNote] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const lock = useRef(false);

  const word = queue[index];

  useEffect(() => { lock.current = false; }, [index, flipped]);
  useEffect(() => () => fade.stopAnimation(), [fade]);
  useEffect(() => {
    // Автопроизношение нового слова, если звук включён (web — сразу работает).
    if (store.sound && word) speak(word.en);
  }, [index]);

  const pulse = () => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
  };
  const flip = () => { setFlipped(true); pulse(); };

  const answer = (remembered) => {
    if (lock.current || !word) return;
    lock.current = true;
    recordAnswer(word.id, remembered);
    const next = {
      remembered: remembered ? [...answers.remembered, word.id] : answers.remembered,
      forgot: remembered ? answers.forgot : [...answers.forgot, word.id],
    };
    setAnswers(next);
    if (index + 1 < queue.length) {
      setFlipped(false);
      setIndex(index + 1);
      pulse();
    } else {
      completeSession({ setId: set.id, total: queue.length, remembered: next.remembered.length, forgot: next.forgot.length, repeat: isRepeat });
      navigation.replace('Results', { setId: set.id, rememberedIds: next.remembered, forgotIds: next.forgot, total: queue.length, repeat: isRepeat });
    }
  };

  const requestExit = () => {
    if (index === 0 && !flipped) navigation.goBack();
    else setExitVisible(true);
  };

  const cardAnim = {
    opacity: fade,
    transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.BACKGROUND }}>
      <View style={s.header}>
        <Pressable onPress={requestExit} hitSlop={12} accessibilityRole="button" accessibilityLabel="Назад" style={{ padding: 4 }}>
          <Ionicons name="chevron-back" size={26} color={colors.PRIMARY} />
        </Pressable>
        <Text style={s.headerTitle}>Тренировка</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 28 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {!word ? (
          <AppCard style={{ alignItems: 'center', paddingVertical: 28 }}>
            <Text style={s.hintTitle}>Нет слов для повторения</Text>
            <AppButton title="Назад к набору" variant="outline" onPress={() => navigation.goBack()} style={{ marginTop: 14 }} />
          </AppCard>
        ) : (
          <>
            <AppCard style={{ padding: 14 }}>
              <View style={s.progressRow}>
                <Text style={s.progressTitle}>{set.title}</Text>
                <Text style={s.progressCount}>{index + 1} / {queue.length}</Text>
              </View>
              <View style={s.bar}><View style={[s.fill, { width: `${Math.round(((index + 1) / queue.length) * 100)}%` }]} /></View>
            </AppCard>

            <AppCard style={s.flashcard}>
              <Animated.View style={[{ alignItems: 'center', width: '100%' }, cardAnim]}>
                {!flipped ? (
                  <>
                    <StatusBadge status="info" label="английский" uppercase size="sm" />
                    <Text style={s.term}>{word.en}</Text>
                    <Text style={s.ipa}>{word.ipa}</Text>
                    <AppButton
                      title="Послушать" variant="secondary" size="sm" fullWidth={false} leftIcon="volume-high-outline"
                      style={{ marginTop: 22 }}
                      onPress={() => { if (!speak(word.en)) setSpeechNote(true); }}
                    />
                    {speechNote && <Text style={s.speechNote}>Озвучка доступна в web-версии</Text>}
                  </>
                ) : (
                  <>
                    <StatusBadge status="info" label="перевод" uppercase size="sm" />
                    <Text style={[s.translation, getTranslation(word, store.language).length > 14 && { fontSize: 28 }]}>
                      {getTranslation(word, store.language)}
                    </Text>
                    <Text style={s.ipa}>{word.en}  {word.ipa}</Text>
                    <View style={s.cardDivider} />
                    <Text style={s.example}>{word.ex}</Text>
                    <Text style={s.exampleTr}>{getExampleTranslation(word, store.language)}</Text>
                  </>
                )}
              </Animated.View>
            </AppCard>

            <AppCard tone="soft" noBorder style={{ marginTop: 16 }}>
              <Text style={s.hintTitle}>{flipped ? 'Удалось вспомнить слово?' : 'Вспомните перевод'}</Text>
              <Text style={s.hintText}>
                {flipped
                  ? 'Слова, которые не вспомнили, можно повторить после тренировки.'
                  : 'Попробуйте ответить сами, затем переверните карточку.'}
              </Text>
            </AppCard>

            {!flipped ? (
              <AppButton title="Показать перевод" size="lg" onPress={flip} style={{ marginTop: 16 }} />
            ) : (
              <View style={s.answerRow}>
                <AppButton title="Не помню" size="lg" variant="outline" leftIcon="close" style={{ flex: 1 }} onPress={() => answer(false)} />
                <AppButton title="Помню" size="lg" leftIcon="checkmark" style={{ flex: 1 }} onPress={() => answer(true)} />
              </View>
            )}
          </>
        )}
      </ScrollView>

      <AppModal
        visible={exitVisible}
        onClose={() => setExitVisible(false)}
        title="Прервать тренировку?"
        message="Результат этой сессии не будет сохранён в итогах."
        icon="alert-circle" iconColor={colors.ERROR} iconBg={colors.CORAL_SOFT}
        actions={[
          { title: 'Продолжить', variant: 'outline' },
          { title: 'Выйти', variant: 'danger', onPress: () => navigation.goBack() },
        ]}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.PRIMARY },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  progressTitle: { fontSize: 14, fontWeight: '600', color: colors.TEXT },
  progressCount: { fontSize: 14, fontWeight: '700', color: colors.PRIMARY },
  bar: { height: 6, borderRadius: 6, backgroundColor: colors.CARD, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.PRIMARY, borderRadius: 6 },
  flashcard: { minHeight: 340, alignItems: 'center', justifyContent: 'center', paddingVertical: 32, marginTop: 16 },
  term: { fontSize: 44, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 18, textAlign: 'center' },
  translation: { fontSize: 40, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 18, textAlign: 'center' },
  ipa: { fontSize: 16, color: colors.TEXT_MUTED, marginTop: 8, textAlign: 'center' },
  cardDivider: { width: '70%', height: 1, backgroundColor: colors.BORDER, marginVertical: 18 },
  example: { fontSize: 16, fontWeight: '600', color: colors.TEXT, textAlign: 'center' },
  exampleTr: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 6, textAlign: 'center' },
  hintTitle: { fontSize: 14, fontWeight: '700', color: colors.PRIMARY_DEEP },
  hintText: { fontSize: 13, lineHeight: 19, color: colors.TEXT_MUTED, marginTop: 4 },
  answerRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  speechNote: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 10 },
});