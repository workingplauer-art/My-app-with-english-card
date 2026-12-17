/** Приветствие с аватаром и серией дней — используется на главной. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../store/authStore';
import { useLearning, getStreak } from '../store/learningStore';
import { colors } from '../constants/colors';
import { plural } from '../utils/plural';

export default function ProfileBanner() {
  const { user } = useAuth();
  const store = useLearning();
  const streak = getStreak(store);
  const name = user?.name || 'Друг';
  return (
    <View style={s.row}>
      <View style={s.avatar}><Text style={s.initial}>{name.trim().charAt(0).toUpperCase()}</Text></View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.hello}>Привет, {name}!</Text>
        <Text style={s.sub}>Готов учить новые слова?</Text>
      </View>
      <View style={s.streak}>
        <Ionicons name="flame" size={14} color={colors.AMBER_INK} />
        <Text style={s.streakText}>{streak} {plural(streak, 'день', 'дня', 'дней')}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 18, fontWeight: '800', color: colors.PRIMARY_DEEP },
  hello: { fontSize: 18, fontWeight: '700', color: colors.TEXT },
  sub: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 2 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.AMBER_SOFT, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 5 },
  streakText: { fontSize: 12, fontWeight: '700', color: colors.AMBER_INK },
});