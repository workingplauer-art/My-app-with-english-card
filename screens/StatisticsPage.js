import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';
import { colors } from '../constants/colors';
import { fetchLearningStatsRequest } from '../api/randomCardsApi';

function makeUtcDayKey(date) {
  return date.toISOString().slice(0, 10);
}

function makeLastSevenDays() {
  const today = new Date();
  const result = [];
  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(Date.UTC(
      today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset
    ));
    result.push({
      day: makeUtcDayKey(date),
      label: date.toLocaleDateString('ru-RU', { weekday: 'short', timeZone: 'UTC' }),
      today: offset === 0
    });
  }
  return result;
}

export default function StatisticsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchLearningStatsRequest();
      if (!result.ok) {
        setError(result.error || 'Не удалось загрузить статистику.');
        setStats(null);
      } else {
        setStats(result.data);
      }
    } catch (e) {
      setError(e?.message || 'Ошибка соединения.');
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const weekRows = useMemo(() => {
    const answerMap = new Map(
      (Array.isArray(stats?.week) ? stats.week : [])
        .map((item) => [item.day, Number(item.answers) || 0])
    );
    return makeLastSevenDays().map((day) => ({
      ...day,
      answers: answerMap.get(day.day) || 0
    }));
  }, [stats]);
  const maxWeek = Math.max(1, ...weekRows.map((item) => item.answers));

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Text style={s.title}>Статистика</Text>

      {loading ? (
        <ActivityIndicator color={colors.PRIMARY} size="large" />
      ) : error ? (
        <AppCard>
          <Text style={s.error}>{error}</Text>
          <AppButton title="Повторить" onPress={load} style={{ marginTop: 12 }} />
        </AppCard>
      ) : (
        <>
          <Text style={s.caption}>
            Показаны ответы, которые сервер успешно сохранил.
          </Text>

          <View style={s.grid}>
            <AppCard style={s.statCard}>
              <Text style={s.number}>{stats?.totalAnswers || 0}</Text>
              <Text style={s.label}>Всего ответов</Text>
            </AppCard>
            <AppCard style={s.statCard}>
              <Text style={s.number}>{stats?.remembered || 0}</Text>
              <Text style={s.label}>Вспомнил</Text>
            </AppCard>
            <AppCard style={s.statCard}>
              <Text style={s.number}>{stats?.uniqueWords || 0}</Text>
              <Text style={s.label}>Разных слов</Text>
            </AppCard>
            <AppCard style={s.statCard}>
              <Text style={s.number}>{stats?.todayAnswers || 0}</Text>
              <Text style={s.label}>Ответов сегодня</Text>
            </AppCard>
          </View>

          <AppCard style={{ marginTop: 14 }}>
            <Text style={s.section}>Сегодня</Text>
            <Text style={s.today}>
              Вспомнил: {stats?.todayRemembered || 0} из {stats?.todayAnswers || 0}
            </Text>
            {(stats?.totalAnswers || 0) === 0 && (
              <Text style={s.empty}>
                Пока нет занятий. Пройдите тренировку, и здесь появятся реальные результаты.
              </Text>
            )}
          </AppCard>

          <AppCard style={{ marginTop: 14 }}>
            <View style={s.weekHeader}>
              <Text style={s.section}>Последние 7 дней</Text>
              <Text style={s.weekHint}>Ответы</Text>
            </View>
            <View style={s.chart}>
              {weekRows.map((item) => {
                const height = item.answers > 0
                  ? Math.max(7, Math.round((item.answers / maxWeek) * 104))
                  : 3;
                return (
                  <View key={item.day} style={s.dayColumn}>
                    <Text style={s.dayValue}>{item.answers}</Text>
                    <View style={s.barArea}>
                      <View style={[
                        s.dayBar,
                        { height },
                        item.today && s.dayBarToday,
                        item.answers === 0 && s.dayBarEmpty
                      ]} />
                    </View>
                    <Text style={[s.dayLabel, item.today && s.dayLabelToday]}>
                      {item.label}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={s.chartNote}>
              Даты недельного графика группируются сервером по UTC.
            </Text>
          </AppCard>

          <AppButton
            title="Обновить статистику"
            variant="outline"
            onPress={load}
            style={{ marginTop: 16 }}
          />
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { padding: 22, paddingBottom: 35 },
  title: { fontSize: 28, fontWeight: '700', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 18 },
  caption: { fontSize: 13, color: colors.TEXT_MUTED, textAlign: 'center', marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48%', minHeight: 105, justifyContent: 'center' },
  number: { fontSize: 28, fontWeight: '800', color: colors.PRIMARY_DEEP, textAlign: 'center' },
  label: { fontSize: 13, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 5 },
  section: { fontSize: 17, fontWeight: '700', color: colors.TEXT },
  today: { fontSize: 15, color: colors.TEXT, marginTop: 10 },
  empty: { fontSize: 13, lineHeight: 19, color: colors.TEXT_MUTED, marginTop: 12 },
  error: { fontSize: 14, color: colors.ERROR },
  weekHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekHint: { fontSize: 12, color: colors.TEXT_MUTED },
  chart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16 },
  dayColumn: { flex: 1, alignItems: 'center' },
  dayValue: { fontSize: 11, color: colors.TEXT_MUTED, marginBottom: 5 },
  barArea: { height: 108, justifyContent: 'flex-end', alignItems: 'center' },
  dayBar: { width: 16, borderRadius: 7, backgroundColor: colors.PRIMARY },
  dayBarToday: { backgroundColor: colors.PRIMARY_DEEP },
  dayBarEmpty: { backgroundColor: colors.BORDER },
  dayLabel: { fontSize: 11, color: colors.TEXT_MUTED, marginTop: 8, textTransform: 'lowercase' },
  dayLabelToday: { color: colors.PRIMARY_DEEP, fontWeight: '800' },
  chartNote: { fontSize: 11, color: colors.TEXT_MUTED, marginTop: 12 }
});