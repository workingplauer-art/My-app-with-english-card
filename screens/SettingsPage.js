/**
 * Настройки по скетчу: языковая карточка, «Обучение» (цель → экран DailyGoal,
 * язык → AppBottomSheet, звук), «Уведомления», сброс прогресса через AppModal
 * с возможностью отмены. Alert не используется — экран работает и на web.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import AppBottomSheet from '../components/ui/AppBottomSheet';
import AppModal from '../components/ui/AppModal';
import { LANGUAGES, languageLabel } from '../data/sets';
import { useLearning, setGoal, setLanguage, setSound, setReminders, resetProgress, undoReset } from '../store/learningStore';
import { colors } from '../constants/colors';

function Row({ icon, title, subtitle, onPress, right, danger = false }) {
  const body = (
    <View style={s.row}>
      <View style={[s.tile, danger && { backgroundColor: colors.CORAL_SOFT }]}>
        <Ionicons name={icon} size={21} color={danger ? colors.CORAL_INK : colors.PRIMARY} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle}>{title}</Text>
        <Text style={s.rowSub}>{subtitle}</Text>
      </View>
      {right}
    </View>
  );
  if (onPress) return <TouchableOpacity activeOpacity={0.7} onPress={onPress} accessibilityRole="button">{body}</TouchableOpacity>;
  return body;
}

export default function SettingsPage({ navigation }) {
  const store = useLearning();
  const [langVisible, setLangVisible] = useState(false);
  const [resetVisible, setResetVisible] = useState(false);
  const [undoVisible, setUndoVisible] = useState(false);
  const undoTimer = useRef(null);

  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);

  const doReset = () => {
    resetProgress();
    setUndoVisible(true);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoVisible(false), 6000);
  };
  const undo = () => {
    undoReset();
    setUndoVisible(false);
    if (undoTimer.current) clearTimeout(undoTimer.current);
  };
  const switchProps = { thumbColor: colors.WHITE, trackColor: { false: colors.BORDER, true: colors.PRIMARY }, ios_backgroundColor: colors.BORDER };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Настройки</Text>

      {undoVisible && (
        <AppCard tone="soft" noBorder style={s.undo}>
          <Text style={s.undoText}>Прогресс сброшен.</Text>
          <AppButton title="Вернуть" size="sm" variant="secondary" fullWidth={false} onPress={undo} />
        </AppCard>
      )}

      <AppCard onPress={() => setLangVisible(true)} style={{ marginBottom: 24 }}>
        <View style={s.row}>
          <View style={s.tile}><Ionicons name="book-outline" size={21} color={colors.PRIMARY} /></View>
          <View style={{ flex: 1 }}>
            <Text style={[s.rowTitle, { color: colors.PRIMARY_DEEP }]}>Английский язык</Text>
            <Text style={s.rowSub}>Перевод на {languageLabel(store.language).toLowerCase()}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.TEXT_MUTED} />
        </View>
      </AppCard>

      <Text style={s.section}>Обучение</Text>
      <AppCard padded={false} style={{ marginBottom: 24 }}>
        <Row icon="sync-outline" title="Дневная цель" subtitle={`${store.goal} слов в день`}
          onPress={() => navigation.navigate('DailyGoal')}
          right={<Ionicons name="chevron-forward" size={20} color={colors.TEXT_MUTED} />} />
        <View style={s.sep} />
        <Row icon="language-outline" title="Язык перевода" subtitle={languageLabel(store.language)}
          onPress={() => setLangVisible(true)}
          right={<Ionicons name="chevron-forward" size={20} color={colors.TEXT_MUTED} />} />
        <View style={s.sep} />
        <Row icon="volume-high-outline" title="Звук карточек" subtitle="Произношение слов"
          right={<Switch value={store.sound} onValueChange={setSound} {...switchProps} />} />
      </AppCard>

      <Text style={s.section}>Уведомления</Text>
      <AppCard padded={false} style={{ marginBottom: 24 }}>
        <Row icon="notifications-outline" title="Напоминания" subtitle="Каждый день в 19:00"
          right={<Switch value={store.reminders} onValueChange={setReminders} {...switchProps} />} />
      </AppCard>

      <Text style={s.section}>Данные</Text>
      <AppCard padded={false}>
        <Row icon="trash-outline" title="Сбросить прогресс" subtitle="Слова, статистика и серии" danger
          onPress={() => setResetVisible(true)}
          right={<Ionicons name="chevron-forward" size={20} color={colors.CORAL_INK} />} />
      </AppCard>

      <AppBottomSheet visible={langVisible} onClose={() => setLangVisible(false)} title="Язык перевода">
        {LANGUAGES.map((l, i) => {
          const active = store.language === l.code;
          return (
            <View key={l.code}>
              {i > 0 && <View style={[s.sep, { marginLeft: 0 }]} />}
              <TouchableOpacity
                style={s.langOption} activeOpacity={0.7}
                onPress={() => { setLanguage(l.code); setLangVisible(false); }}
                accessibilityRole="radio" accessibilityState={{ selected: active }}
              >
                <View style={[s.radio, active && { borderColor: colors.PRIMARY }]}>
                  {active && <View style={s.radioDot} />}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.rowTitle}>{l.label}</Text>
                  <Text style={s.rowSub}>{l.native}</Text>
                </View>
                {active && <Ionicons name="checkmark" size={20} color={colors.PRIMARY} />}
              </TouchableOpacity>
            </View>
          );
        })}
      </AppBottomSheet>

      <AppModal
        visible={resetVisible}
        onClose={() => setResetVisible(false)}
        title="Сбросить прогресс?"
        message="Изученные слова и статистика будут очищены. Сразу после сброса действие можно отменить."
        icon="trash-outline" iconColor={colors.CORAL_INK} iconBg={colors.CORAL_SOFT}
        actions={[
          { title: 'Отмена', variant: 'outline' },
          { title: 'Сбросить', variant: 'danger', onPress: doReset },
        ]}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 35 },
  title: { fontSize: 28, fontWeight: '600', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 24 },
  section: { fontSize: 19, fontWeight: '700', color: colors.TEXT, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 74, paddingHorizontal: 14, paddingVertical: 11 },
  tile: { width: 46, height: 46, borderRadius: 13, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  rowTitle: { fontSize: 16, fontWeight: '700', color: colors.TEXT, marginBottom: 3 },
  rowSub: { fontSize: 14, color: colors.TEXT_MUTED },
  sep: { height: 1, backgroundColor: colors.BORDER, marginLeft: 73 },
  undo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingVertical: 10 },
  undoText: { fontSize: 14, fontWeight: '600', color: colors.PRIMARY_DEEP },
  langOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.BORDER, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.PRIMARY },
});