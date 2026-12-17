/** Карточки по скетчу: «Подборка дня» + список всех наборов с живым прогрессом. */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppCard from '../components/ui/AppCard';
import StatusBadge from '../components/ui/StatusBadge';
import { SETS } from '../data/sets';
import { useLearning, getSetProgress } from '../store/learningStore';
import { colors } from '../constants/colors';
import { wordsLabel, setsLabel } from '../utils/plural';

export default function CardsPage({ navigation }) {
  const store = useLearning();
  const featured = SETS.find((x) => x.featured) || SETS[0];

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.title}>Карточки</Text>

      <AppCard onPress={() => navigation.navigate('Set', { setId: featured.id })} style={{ marginBottom: 26 }}>
        <View style={s.featuredTop}>
          <Text style={s.featuredKicker}>Подборка дня</Text>
          <StatusBadge status="info" label={wordsLabel(featured.words.length)} size="sm" />
        </View>
        <Text style={s.featuredTitle}>Начните с базовых слов</Text>
        <Text style={s.featuredText}>{featured.description}</Text>
      </AppCard>

      <View style={s.listHeader}>
        <Text style={s.section}>Все наборы</Text>
        <Text style={s.muted}>{setsLabel(SETS.length)}</Text>
      </View>

      {SETS.map((set) => {
        const { studied, total } = getSetProgress(store, set.id);
        return (
          <AppCard key={set.id} onPress={() => navigation.navigate('Set', { setId: set.id })} style={{ marginBottom: 12 }}>
            <View style={s.row}>
              <View style={s.tile}><Ionicons name={set.icon} size={22} color={colors.PRIMARY} /></View>
              <View style={{ flex: 1, marginLeft: 13 }}>
                <Text style={s.setTitle}>{set.title}</Text>
                <Text style={s.setSub} numberOfLines={1}>{set.subtitle}</Text>
                <View style={s.metaRow}>
                  <Text style={s.count}>{wordsLabel(total)}</Text>
                  {studied > 0 && (
                    <>
                      <View style={s.miniBar}><View style={[s.miniFill, { width: `${Math.round((studied / total) * 100)}%` }]} /></View>
                      <Text style={s.mutedSmall}>{studied}/{total}</Text>
                    </>
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.TEXT_MUTED} />
            </View>
          </AppCard>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 30 },
  title: { fontSize: 28, fontWeight: '600', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 22 },
  featuredTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  featuredKicker: { fontSize: 13, fontWeight: '700', color: colors.PRIMARY },
  featuredTitle: { fontSize: 21, fontWeight: '800', color: colors.PRIMARY_DEEP, marginBottom: 8 },
  featuredText: { fontSize: 14, lineHeight: 20, color: colors.TEXT_MUTED },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  section: { fontSize: 18, fontWeight: '700', color: colors.TEXT },
  muted: { fontSize: 13, color: colors.TEXT_MUTED },
  mutedSmall: { fontSize: 12, color: colors.TEXT_MUTED },
  row: { flexDirection: 'row', alignItems: 'center' },
  tile: { width: 46, height: 46, borderRadius: 13, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' },
  setTitle: { fontSize: 16, fontWeight: '700', color: colors.TEXT },
  setSub: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  count: { fontSize: 12, fontWeight: '700', color: colors.PRIMARY },
  miniBar: { width: 64, height: 4, borderRadius: 2, backgroundColor: colors.BORDER, overflow: 'hidden' },
  miniFill: { height: '100%', backgroundColor: colors.MINT, borderRadius: 2 },
});