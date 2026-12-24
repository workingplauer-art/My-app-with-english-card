import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import AppCard from '../components/ui/AppCard';
import { colors } from '../constants/colors';
import { fetchRandomCardsRequest } from '../api/randomCardsApi';

const LEVELS = [
  { id: 'easy', title: 'Лёгкий уровень', count: 5, description: 'Короткие и распространённые слова.' },
  { id: 'medium', title: 'Средний уровень', count: 10, description: 'Более длинные и менее простые слова.' },
  { id: 'hard', title: 'Сложный уровень', count: 15, description: 'Длинные слова и сложная лексика.' }
];

export default function CardsPage({ navigation }) {
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');

  const start = async (level) => {
    if (loading) return;
    setLoading(level.id);
    setError('');
    try {
      const result = await fetchRandomCardsRequest(level.id);
      if (!result.ok) {
        setError(result.error || 'Не удалось загрузить слова.');
        return;
      }
      const words = result.data.words;
      if (!words.length) {
        setError('Словарь не вернул слова. Попробуйте ещё раз.');
        return;
      }
      navigation.navigate('Learning', {
        dynamicWords: words,
        difficulty: level.id,
        setTitle: level.title
      });
    } catch (e) {
      setError(e?.message || 'Ошибка соединения с сервером.');
    } finally {
      setLoading('');
    }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Text style={s.title}>Карточки</Text>
      <Text style={s.subtitle}>
        Слова загружаются из внешнего словаря. При каждом запуске подборка случайная.
      </Text>

      {LEVELS.map((level) => (
        <Pressable key={level.id} onPress={() => start(level)} disabled={!!loading}>
          <AppCard style={s.card}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>{level.title}</Text>
                <Text style={s.description}>{level.description}</Text>
                <Text style={s.count}>{level.count} слов за тренировку</Text>
              </View>
              {loading === level.id
                ? <ActivityIndicator color={colors.PRIMARY} />
                : <Text style={s.arrow}>›</Text>}
            </View>
          </AppCard>
        </Pressable>
      ))}

      {!!error && (
        <AppCard style={s.errorCard}>
          <Text style={s.error}>{error}</Text>
          <Text style={s.retry}>Нажмите на уровень ещё раз, чтобы повторить загрузку.</Text>
        </AppCard>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { padding: 22, paddingBottom: 35 },
  title: { fontSize: 28, fontWeight: '700', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 14, lineHeight: 21, color: colors.TEXT_MUTED, textAlign: 'center', marginBottom: 22 },
  card: { marginBottom: 13 },
  row: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.TEXT },
  description: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 5 },
  count: { fontSize: 13, fontWeight: '700', color: colors.PRIMARY, marginTop: 9 },
  arrow: { fontSize: 30, color: colors.PRIMARY, marginLeft: 12 },
  errorCard: { marginTop: 8 },
  error: { color: colors.ERROR, fontSize: 14, fontWeight: '600' },
  retry: { color: colors.TEXT_MUTED, fontSize: 12, marginTop: 6 }
});