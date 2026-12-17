/** Главная по скетчу: приветствие, живая цель дня, подсказка, кнопка «Карточки», «Слово дня». */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import ProfileBanner from '../components/ProfileBanner';
import { useLearning, getTodayCount } from '../store/learningStore';
import { SETS, getTranslation } from '../data/sets';
import { colors } from '../constants/colors';
import { wordsLabel } from '../utils/plural';
import { AlignJustify } from 'lucide-react-native';

const ALL_WORDS = SETS.flatMap((set) => set.words.map((w) => ({ ...w, setId: set.id, setTitle: set.title })));

export default function HomePage({ navigation }) {
  const store = useLearning();
  const today = getTodayCount(store);
  const goal = store.goal;
  const pct = Math.min(100, Math.round((today / goal) * 100));
  const wod = ALL_WORDS[new Date().getDate() % ALL_WORDS.length];

  const message =
    today === 0 ? `Вы еще не начали учить?\nНачните с ${wordsLabel(goal)}`
    : today < goal ? `Осталось ${wordsLabel(goal - today)} до цели.\nПродолжайте — вы уже в темпе!`
    : 'Цель на сегодня выполнена!\nЗакрепите слова или отдохните до завтра.';

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Главная</Text>
      <ProfileBanner />

      <View style={{ marginBottom: 24 }}>
        <Text style={s.goalLabel}>Твоя цель сегодня</Text>
        <Text style={s.goalValue}>{today} / {goal} слов</Text>
        <View style={s.progressBg}><View style={[s.progressFill, { width: `${pct}%` }]} /></View>
      </View>

      <AppCard tone="muted" style={{ marginBottom: 28 }}>
        <Text style={s.message}>{message}</Text>
      </AppCard>

      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <View style={s.wantPill }><Text style={s.wantText}>Хотите начать?</Text></View>
        <AppButton title="Карточки" size="large" onPress={() => navigation.navigate('Cards')} style={{ width: '88%', marginTop: 15, justifyContent:'center', alignSelf:'center' }} />
      </View>

      <AppCard tone="dark" noBorder padded={false} onPress={() => navigation.navigate('Set', { setId: wod.setId })} style={{ height: 200, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <View style={s.circleA} /><View style={s.circleB} />
        <View style={{ padding: 20 }}>
          <View style={s.wodBadge}><Text style={s.wodBadgeText}>СЛОВО ДНЯ</Text></View>
          <Text style={s.wodWord}>{wod.en}</Text>
          <Text style={s.wodIpa}>{wod.ipa} · {getTranslation(wod, store.language)}</Text>
          <View style={s.wodRow}>
            <Text style={s.wodSet}>Набор «{wod.setTitle}»</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.WHITE} />
          </View>
        </View>
      </AppCard>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 30 },
  title: { fontSize: 28, fontWeight: '600', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 20 },
  goalLabel: { fontSize: 15, color: colors.TEXT_MUTED },
  goalValue: { fontSize: 16, fontWeight: '700', color: colors.TEXT, marginTop: 2, marginBottom: 8 },
  progressBg: { height: 6, backgroundColor: colors.BORDER, borderRadius: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.PRIMARY, borderRadius: 6 },
  message: { fontSize: 18, lineHeight: 26, color: colors.PRIMARY_DEEP, fontWeight: '600' },
  wantPill: { width: '60%', borderWidth: 6, borderColor: colors.BORDER, borderRadius: 32, paddingVertical: 3, backgroundColor: colors.WHITE, boxShadow: '0 0 15px rgb(0, 0, 0);'},
  wantText: { textAlign: 'center', fontSize: 22, color: colors.AMBER_INK, fontWeight: '600' },
  circleA: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.06)', top: -70, right: -50 },
  circleB: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(122,90,248,0.25)', top: 30, right: 40 },
  wodBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  wodBadgeText: { color: colors.WHITE, fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  wodWord: { color: colors.WHITE, fontSize: 34, fontWeight: '800' },
  wodIpa: { color: 'rgba(255,255,255,0.7)', fontSize: 15, marginTop: 4 },
  wodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  wodSet: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
});