/** Статистика по скетчу, но вся из learningStore: цель дня, график за 7 дней,
 * итоги и прогресс по наборам. Сегодняшний столбец подсвечен. */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AppCard from '../components/ui/AppCard';
import StatusBadge from '../components/ui/StatusBadge';
import { SETS } from '../data/sets';
import { useLearning, getTodayCount, getWeek, getRuns, getSetProgress } from '../store/learningStore';
import { colors } from '../constants/colors';
import { cardsLabel, plural } from '../utils/plural';

export default function StatisticsPage() {
  const store = useLearning();
  const today = getTodayCount(store);
  const goalDone = today >= store.goal;
  const week = getWeek(store);
  const max = Math.max(...week.map((d) => d.value), 1);
  const weekTotal = week.reduce((a, d) => a + d.value, 0);
  const activeDays = week.filter((d) => d.value > 0).length;
  const runs = getRuns(store);

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Статистика</Text>

      <AppCard style={{ marginBottom: 18 }}>
        <View style={s.header}>
          <Text style={s.cardTitle}>Цель на сегодня</Text>
          <StatusBadge status={goalDone ? 'completed' : 'in_progress'} label={goalDone ? 'Готово' : 'В процессе'} size="sm" />
        </View>
        <Text style={s.goalValue}>{today} / {store.goal} карточек</Text>
        <View style={s.bar}><View style={[s.fill, { width: `${Math.min(100, Math.round((today / store.goal) * 100))}%` }]} /></View>
      </AppCard>

      <AppCard style={{ marginBottom: 18 }}>
        <View style={s.header}>
          <Text style={s.cardTitle}>Активность</Text>
          <StatusBadge status="info" label="7 дней" size="sm" />
        </View>
        <Text style={s.chartSub}>Карточек за день</Text>
        <View style={s.chart}>
          {week.map((d) => (
            <View style={s.col} key={d.key}>
              <Text style={[s.barValue, d.isToday && { color: colors.PRIMARY_DEEP, fontWeight: '700' }]}>{d.value}</Text>
              <View style={s.barArea}>
                <View style={[
                  s.chartBar,
                  d.value > 0
                    ? { height: Math.max(10, Math.round((d.value / max) * 88)), backgroundColor: d.isToday ? colors.PRIMARY_DEEP : colors.PRIMARY }
                    : { height: 3, backgroundColor: colors.BORDER },
                ]} />
              </View>
              <Text style={[s.dayLabel, d.isToday && { color: colors.PRIMARY_DEEP, fontWeight: '700' }]}>{d.label}</Text>
            </View>
          ))}
        </View>
        <View style={s.weekTotal}>
          <Text style={s.muted}>Всего за неделю</Text>
          <Text style={s.weekTotalValue}>{cardsLabel(weekTotal)}</Text>
        </View>
      </AppCard>

      <View style={s.summary}>
        <View style={s.summaryItem}>
          <Text style={s.summaryNum}>{activeDays}</Text>
          <Text style={s.summaryLabel}>{plural(activeDays, 'День занятий', 'Дня занятий', 'Дней занятий')}</Text>
        </View>
        <View style={s.summaryItem}>
          <Text style={s.summaryNum}>{runs}</Text>
          <Text style={s.summaryLabel}>{plural(runs, 'Набор завершён', 'Набора завершено', 'Наборов завершено')}</Text>
        </View>
      </View>

      <Text style={s.section}>Прогресс по наборам</Text>
      <AppCard>
        {SETS.map((set, i) => {
          const { studied, total } = getSetProgress(store, set.id);
          return (
            <View key={set.id} style={{ marginTop: i === 0 ? 0 : 14 }}>
              <View style={s.header}>
                <Text style={s.setRowTitle}>{set.title}</Text>
                {studied === total
                  ? <StatusBadge status="completed" label="Готово" size="sm" />
                  : <Text style={s.muted}>{studied}/{total}</Text>}
              </View>
              <View style={[s.bar, { marginTop: 6 }]}>
                <View style={[s.fill, { width: `${Math.round((studied / total) * 100)}%`, backgroundColor: studied === total ? colors.MINT : colors.PRIMARY }]} />
              </View>
            </View>
          );
        })}
      </AppCard>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 35 },
  title: { fontSize: 28, fontWeight: '600', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.TEXT },
  goalValue: { fontSize: 26, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 12, marginBottom: 10 },
  bar: { height: 7, borderRadius: 7, backgroundColor: colors.BORDER, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.PRIMARY, borderRadius: 7 },
  chartSub: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 12 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16, height: 140 },
  col: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barValue: { fontSize: 13, color: colors.TEXT_MUTED, marginBottom: 5 },
  barArea: { height: 90, justifyContent: 'flex-end', alignItems: 'center' },
  chartBar: { width: 21, borderRadius: 6 },
  dayLabel: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 8 },
  weekTotal: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  muted: { fontSize: 13, color: colors.TEXT_MUTED },
  weekTotalValue: { fontSize: 15, color: colors.PRIMARY_DEEP, fontWeight: '700' },
  summary: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 24 },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryNum: { fontSize: 27, fontWeight: '800', color: colors.PRIMARY_DEEP, marginBottom: 5 },
  summaryLabel: { fontSize: 13, color: colors.TEXT_MUTED, textAlign: 'center' },
  section: { fontSize: 18, fontWeight: '700', color: colors.TEXT, marginBottom: 12 },
  setRowTitle: { fontSize: 14, fontWeight: '600', color: colors.TEXT },
});