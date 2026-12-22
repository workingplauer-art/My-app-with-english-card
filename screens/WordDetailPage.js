/**
 * Карточка слова: данные из внешнего API (через dictionaryStore).
 * Принимает { word, preview } — preview показывает шапку мгновенно,
 * пока грузится полный ответ. Синонимы → push этого же экрана с новым словом.
 */
import React, { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../components/ui/AppButton';
import {
  useDictionary, loadWord, refreshWord, toggleSavedWord, getWordData, isSaved,
} from '../store/dictionaryStore';
import { colors } from '../constants/colors';

export default function WordDetailPage({ route, navigation }) {
  const { word, preview } = route.params || {};
  const store = useDictionary();
  const data = getWordData(store, word);
  const saved = isSaved(store, word);
  const isCurrent = store.currentWord === word;
  const loading = isCurrent && store.status === 'loading';
  const error = isCurrent && store.status === 'error' ? store.error : null;
  const fromCache = isCurrent && store.fromCache;

  useEffect(() => { loadWord(word); }, [word]);

  const phonetic = data?.phonetic || preview?.phonetic || '';
  const translation = data?.translation || preview?.translation || '';

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.head}>
        <View style={{ flex: 1 }}>
          <Text style={s.word}>{word}</Text>
          {!!phonetic && <Text style={s.phonetic}>{phonetic}</Text>}
          {!!translation && <Text style={s.translation}>{translation}</Text>}
        </View>
        <TouchableOpacity style={s.iconBtn} onPress={() => toggleSavedWord(word)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}>
          <Ionicons name={saved ? 'star' : 'star-outline'} size={22} color={saved ? colors.AMBER_INK : colors.PRIMARY} />
        </TouchableOpacity>
        <TouchableOpacity style={s.iconBtn} onPress={() => refreshWord(word)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Обновить">
          <Ionicons name="refresh" size={20} color={colors.PRIMARY} />
        </TouchableOpacity>
      </View>

      <View style={s.badges}>
        {fromCache && <View style={s.badge}><Ionicons name="cloud-offline-outline" size={13} color={colors.TEXT_MUTED} /><Text style={s.badgeText}>из кэша</Text></View>}
        {saved && <View style={[s.badge, { backgroundColor: colors.AMBER_SOFT }]}><Ionicons name="star" size={13} color={colors.AMBER_INK} /><Text style={[s.badgeText, { color: colors.AMBER_INK }]}>в словаре</Text></View>}
        {!!data?.audio && <View style={s.badge}><Ionicons name="volume-high-outline" size={13} color={colors.PRIMARY} /><Text style={[s.badgeText, { color: colors.PRIMARY }]}>есть произношение</Text></View>}
      </View>

      {loading && <View style={s.center}><ActivityIndicator size="large" color={colors.PRIMARY} /></View>}

      {error && (
        <View style={s.card}>
          <Text style={s.errorText}>{error}</Text>
          <View style={{ marginTop: 14 }}>
            <AppButton title="Повторить" onPress={() => refreshWord(word)} />
          </View>
        </View>
      )}

      {!loading && !error && !!preview?.shortDef && !data && (
        <View style={s.card}><Text style={s.def}>{preview.shortDef}</Text></View>
      )}

      {(data?.meanings || []).map((m, mi) => (
        <View key={`${m.partOfSpeech}-${mi}`} style={s.card}>
          <Text style={s.pos}>{m.partOfSpeech}</Text>
          {m.definitions.map((d, di) => (
            <View key={di} style={{ marginTop: 10 }}>
              <Text style={s.def}>{di + 1}. {d.definition}</Text>
              {!!d.example && <Text style={s.example}>«{d.example}»</Text>}
            </View>
          ))}
          {m.synonyms.length > 0 && (
            <>
              <Text style={s.subLabel}>Синонимы</Text>
              <View style={s.chips}>
                {m.synonyms.map((syn) => (
                  <TouchableOpacity
                    key={syn}
                    style={s.chip}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    onPress={() => { if (syn !== word) navigation.push('WordDetail', { word: syn, preview: null }); }}
                  >
                    <Text style={s.chipText}>{syn}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>
      ))}

      {!loading && !error && !data && (
        <View style={s.card}>
          <Text style={s.muted}>Данных пока нет.</Text>
          <View style={{ marginTop: 14 }}><AppButton title="Загрузить" onPress={() => refreshWord(word)} /></View>
        </View>
      )}

      {(data?.sourceUrls || []).length > 0 && (
        <Text style={s.sources}>Источник: {data.sourceUrls.join(', ')}</Text>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 35 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 12 },
  word: { fontSize: 30, fontWeight: '800', color: colors.PRIMARY_DEEP },
  phonetic: { fontSize: 16, color: colors.TEXT_MUTED, marginTop: 4 },
  translation: { fontSize: 16, fontWeight: '600', color: colors.TEXT, marginTop: 6 },
  iconBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.CARD, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 12, fontWeight: '600', color: colors.TEXT_MUTED },
  center: { paddingVertical: 40, alignItems: 'center' },
  card: { backgroundColor: colors.CARD, borderRadius: 16, padding: 16, marginBottom: 14 },
  pos: { fontSize: 13, fontWeight: '700', color: colors.PRIMARY, textTransform: 'uppercase', letterSpacing: 0.5 },
  def: { fontSize: 15, color: colors.TEXT, lineHeight: 21 },
  example: { fontSize: 14, color: colors.TEXT_MUTED, fontStyle: 'italic', marginTop: 5, marginLeft: 14 },
  subLabel: { fontSize: 13, fontWeight: '700', color: colors.TEXT_MUTED, marginTop: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.PRIMARY_SOFT, borderRadius: 100, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.PRIMARY_DEEP },
  errorText: { fontSize: 15, color: colors.CORAL_INK },
  muted: { fontSize: 14, color: colors.TEXT_MUTED },
  sources: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 4 },
});