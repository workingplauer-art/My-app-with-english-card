/**
 * Словарь: поиск слова (подсказки Datamuse), «Мой словарь» и недавние.
 * Переход на WordDetail с параметрами { word, preview } — данные уже
 * полученные из API передаются между экранами при навигации.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDictionary, suggestWords, loadWord, getWordData } from '../store/dictionaryStore';
import { colors } from '../constants/colors';

function previewOf(data) {
  if (!data) return null;
  return {
    phonetic: data.phonetic || '',
    translation: data.translation || '',
    shortDef: data.meanings?.[0]?.definitions?.[0]?.definition || '',
  };
}

export default function DictionaryPage({ navigation }) {
  const store = useDictionary();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) return;
    const t = setTimeout(() => suggestWords(q), 350);
    return () => clearTimeout(t);
  }, [text]);

  const open = (word) => {
    navigation.navigate('WordDetail', { word, preview: previewOf(getWordData(store, word)) });
  };

  const submit = async () => {
    const w = text.trim().toLowerCase();
    if (!w || busy) return;
    setBusy(true);
    const res = await loadWord(w);
    setBusy(false);
    if (res.ok) navigation.navigate('WordDetail', { word: w, preview: previewOf(res.data) });
  };

  const showSuggestions = text.trim().length >= 2;
  const error = store.status === 'error' ? store.error : null;

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={s.title}>Словарь</Text>

      <View style={s.searchRow}>
        <TextInput
          style={s.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          placeholder="Слово на английском…"
          placeholderTextColor={colors.TEXT_MUTED}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Поиск слова"
        />
        <TouchableOpacity style={s.searchBtn} onPress={submit} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Найти">
          {busy ? <ActivityIndicator color={colors.WHITE} /> : <Ionicons name="search" size={22} color={colors.WHITE} />}
        </TouchableOpacity>
      </View>

      {error && (
        <View style={s.errorBox}>
          <Ionicons name="alert-circle" size={18} color={colors.CORAL_INK} />
          <Text style={s.errorText}>{error}</Text>
        </View>
      )}

      {showSuggestions && (
        <View style={s.card}>
          <View style={s.cardHead}>
            <Text style={s.cardTitle}>Подсказки</Text>
            {store.suggesting && <ActivityIndicator size="small" color={colors.PRIMARY} />}
          </View>
          {!store.suggesting && store.suggestions.length === 0 && (
            <Text style={s.muted}>Ничего не найдено — нажмите «Найти» для точного запроса.</Text>
          )}
          {store.suggestions.map((w, i) => (
            <TouchableOpacity key={w} style={[s.row, i > 0 && s.rowBorder]} onPress={() => open(w)} activeOpacity={0.7} accessibilityRole="button">
              <Ionicons name="book-outline" size={18} color={colors.PRIMARY} />
              <Text style={s.rowText}>{w}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.TEXT_MUTED} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {store.saved.length > 0 && (
        <>
          <Text style={s.section}>Мой словарь</Text>
          <View style={s.chips}>
            {store.saved.map((w) => (
              <TouchableOpacity key={w} style={s.chip} onPress={() => open(w)} activeOpacity={0.7} accessibilityRole="button">
                <Ionicons name="star" size={13} color={colors.AMBER_INK} />
                <Text style={s.chipText}>{w}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {store.recent.length > 0 && (
        <>
          <Text style={s.section}>Недавние</Text>
          <View style={s.chips}>
            {store.recent.map((w) => (
              <TouchableOpacity key={w} style={[s.chip, s.chipMuted]} onPress={() => open(w)} activeOpacity={0.7} accessibilityRole="button">
                <Text style={[s.chipText, { color: colors.TEXT }]}>{w}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      <Text style={s.hint}>Данные: Free Dictionary API, Datamuse, MyMemory. Загруженные слова доступны офлайн.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 35 },
  title: { fontSize: 28, fontWeight: '600', color: colors.PRIMARY_DEEP, textAlign: 'center', marginBottom: 20 },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  input: { flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.BORDER, backgroundColor: colors.WHITE, paddingHorizontal: 14, fontSize: 16, color: colors.TEXT },
  searchBtn: { width: 50, height: 50, borderRadius: 12, backgroundColor: colors.PRIMARY, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.CORAL_SOFT, borderRadius: 12, padding: 12, marginBottom: 16 },
  errorText: { flex: 1, fontSize: 14, color: colors.CORAL_INK },
  card: { backgroundColor: colors.CARD, borderRadius: 16, padding: 14, marginBottom: 20 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.TEXT },
  muted: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.BORDER },
  rowText: { flex: 1, fontSize: 16, color: colors.TEXT },
  section: { fontSize: 18, fontWeight: '700', color: colors.TEXT, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.AMBER_SOFT, borderRadius: 100, paddingHorizontal: 12, paddingVertical: 7 },
  chipMuted: { backgroundColor: colors.CARD },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.AMBER_INK },
  hint: { fontSize: 12, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 4 },
});