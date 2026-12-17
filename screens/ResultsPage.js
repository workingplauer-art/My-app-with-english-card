/** Итоги по скетчу: успех/цель, «Вспомнили / На повторение», список «Стоит повторить»,
 * «На главную» и «Повторить слова» (запускает тренировку только по забытым). */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import StatusBadge from '../components/ui/StatusBadge';
import { getSet, SETS, getTranslation } from '../data/sets';
import { useLearning, getTodayCount } from '../store/learningStore';
import { colors } from '../constants/colors';
import { plural, wordsLabel } from '../utils/plural';

export default function ResultsPage({ navigation, route }) {
  const store = useLearning();
  const { setId, rememberedIds = [], forgotIds = [], total = 0, repeat = false } = route.params || {};
  const set = getSet(setId) || SETS[0];
  const goalDone = getTodayCount(store) >= store.goal;
  const forgotWords = set.words.filter((w) => forgotIds.includes(w.id));
  const remaining = Math.max(0, store.goal - getTodayCount(store));

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <AppCard style={{ alignItems: 'center', paddingVertical: 28 }}>
        <View style={[s.checkCircle, { backgroundColor: goalDone ? colors.MINT_SOFT : colors.PRIMARY_SOFT }]}>
          <Ionicons name={goalDone ? 'checkmark' : 'ribbon-outline'} size={30} color={goalDone ? colors.MINT : colors.PRIMARY} />
        </View>
        <Text style={s.headline}>{goalDone ? 'Цель на сегодня выполнена!' : 'Тренировка завершена!'}</Text>
        <Text style={s.sub}>
          Вы прошли {total} {plural(total, 'карточку', 'карточки', 'карточек')} набора «{set.title}».
          {repeat ? ' Повторение закрепляет слова.' : ''}
        </Text>
        {!goalDone && <Text style={s.remaining}>До цели осталось {wordsLabel(remaining)}.</Text>}
      </AppCard>

      <View style={s.statsRow}>
        <AppCard style={s.stat}>
          <Text style={[s.statNum, { color: colors.PRIMARY_DEEP }]}>{rememberedIds.length}</Text>
          <Text style={s.statLabel}>Вспомнили</Text>
        </AppCard>
        <AppCard style={s.stat}>
          <Text style={[s.statNum, { color: colors.AMBER_INK }]}>{forgotIds.length}</Text>
          <Text style={s.statLabel}>На повторение</Text>
        </AppCard>
      </View>

      {forgotWords.length > 0 ? (
        <AppCard padded={false} style={{ marginTop: 16 }}>
          <Text style={s.repeatTitle}>Стоит повторить</Text>
          {forgotWords.map((w, i) => (
            <View key={w.id}>
              {i > 0 && <View style={s.sep} />}
              <View style={s.repeatRow}>
                <View style={s.tile}><Ionicons name="document-text-outline" size={18} color={colors.PRIMARY} /></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.repeatWord}>{w.en}</Text>
                  <Text style={s.repeatTr}>{getTranslation(w, store.language)}</Text>
                </View>
                <StatusBadge status="warning" size="sm" />
              </View>
            </View>
          ))}
        </AppCard>
      ) : (
        <AppCard tone="soft" noBorder style={{ marginTop: 16, alignItems: 'center', flexDirection: 'row', gap: 10 }}>
          <Ionicons name="sparkles" size={20} color={colors.PRIMARY} />
          <Text style={s.perfect}>Все слова вспомнились — отличная память!</Text>
        </AppCard>
      )}

      <AppButton title="На главную" size="lg" style={{ marginTop: 24 }} onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })} />
      {forgotWords.length > 0 && (
        <AppButton
          title={forgotWords.length === 1 ? 'Повторить слово' : `Повторить слова (${forgotWords.length})`}
          size="lg" variant="outline" leftIcon="refresh" style={{ marginTop: 12 }}
          onPress={() => navigation.replace('Learning', { setId: set.id, onlyIds: forgotIds })}
        />
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { padding: 20, paddingBottom: 32 },
  checkCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  headline: { fontSize: 22, fontWeight: '800', color: colors.PRIMARY_DEEP, textAlign: 'center' },
  sub: { fontSize: 14, lineHeight: 20, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 8 },
  remaining: { fontSize: 13, fontWeight: '600', color: colors.AMBER_INK, marginTop: 10 },
  statsRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 18 },
  statNum: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 4 },
  repeatTitle: { fontSize: 16, fontWeight: '700', color: colors.TEXT, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  repeatRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  tile: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' },
  repeatWord: { fontSize: 15, fontWeight: '700', color: colors.TEXT },
  repeatTr: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 1 },
  sep: { height: 1, backgroundColor: colors.BORDER, marginLeft: 66 },
  perfect: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.PRIMARY_DEEP },
});