/** Дневная цель по скетчу: «Ваш темп», радио-выбор 5/10/15, бейдж «Текущая»,
 * подсказка и «Сохранить цель». Сохранение пишет в learningStore. */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import StatusBadge from '../components/ui/StatusBadge';
import { useLearning, setGoal } from '../store/learningStore';
import { colors } from '../constants/colors';

const OPTIONS = [
  { value: 5, title: '5 слов', subtitle: 'Лёгкий старт' },
  { value: 10, title: '10 слов', subtitle: 'Размеренный темп' },
  { value: 15, title: '15 слов', subtitle: 'Больше практики' },
];

export default function DailyGoalPage({ navigation }) {
  const insets = useSafeAreaInsets();
  const store = useLearning();
  const [selected, setSelected] = useState(store.goal);

  return (
    <View style={{ flex: 1, backgroundColor: colors.BACKGROUND }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <AppCard tone="soft" noBorder style={{ marginBottom: 22 }}>
          <View style={s.tempoRow}>
            <View style={s.tempoTile}><Ionicons name="speedometer-outline" size={22} color={colors.PRIMARY} /></View>
            <Text style={s.tempoTitle}>Ваш темп</Text>
          </View>
          <Text style={s.tempoText}>Выберите, сколько слов хотите учить каждый день. Цель можно изменить в любое время.</Text>
        </AppCard>

        <Text style={s.section}>Слов в день</Text>
        {OPTIONS.map((opt) => {
          const active = selected === opt.value;
          return (
            <AppCard
              key={opt.value}
              onPress={() => setSelected(opt.value)}
              style={{ marginBottom: 12, borderColor: active ? colors.PRIMARY : colors.BORDER, borderWidth: active ? 1.5 : 1, backgroundColor: active ? colors.PRIMARY_FAINT : colors.SURFACE }}
            >
              <View style={s.optionRow}>
                <View style={[s.radio, active && { borderColor: colors.PRIMARY }]}>
                  {active && <View style={s.radioDot} />}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.optTitle}>{opt.title}</Text>
                  <Text style={s.optSub}>{opt.subtitle}</Text>
                </View>
                {store.goal === opt.value && <StatusBadge status="info" label="Текущая" size="sm" />}
              </View>
            </AppCard>
          );
        })}

        <AppCard tone="muted" noBorder style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
          <Ionicons name="time-outline" size={20} color={colors.TEXT_MUTED} />
          <Text style={s.hint}>Несколько минут каждый день лучше одного долгого занятия.</Text>
        </AppCard>
      </ScrollView>

      <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <AppButton title="Сохранить цель" size="lg" onPress={() => { setGoal(selected); navigation.goBack(); }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tempoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  tempoTile: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.WHITE, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  tempoTitle: { fontSize: 18, fontWeight: '800', color: colors.PRIMARY_DEEP },
  tempoText: { fontSize: 14, lineHeight: 20, color: colors.TEXT_MUTED },
  section: { fontSize: 18, fontWeight: '700', color: colors.TEXT, marginBottom: 12 },
  optionRow: { flexDirection: 'row', alignItems: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.BORDER, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.PRIMARY },
  optTitle: { fontSize: 16, fontWeight: '700', color: colors.TEXT },
  optSub: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 2 },
  hint: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.TEXT_MUTED },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.BACKGROUND, borderTopWidth: 1, borderTopColor: colors.BORDER },
});