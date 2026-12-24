
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppCard from '../components/ui/AppCard';
import AppButton from '../components/ui/AppButton';
import { colors } from '../constants/colors';
import { fetchLearningStatsRequest } from '../api/randomCardsApi';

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
          <Text style={s.caption}>Показаны только ответы, сохранённые сервером.</Text>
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
              <Text style={s.empty}>Пока нет занятий. Пройдите тренировку, и здесь появятся реальные результаты.</Text>
            )}
          </AppCard>
          <AppButton title="Обновить статистику" variant="outline" onPress={load} style={{ marginTop: 16 }} />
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
  error: { fontSize: 14, color: colors.ERROR }
});