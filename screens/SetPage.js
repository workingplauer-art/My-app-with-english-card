/** Набор: языковая карточка, прогресс «Изучено», список слов со статусами,
 * превью слова в шторке (AppBottomSheet), кнопка «Начать тренировку». */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppButton from '../components/ui/AppButton';
import AppCard from '../components/ui/AppCard';
import StatusBadge from '../components/ui/StatusBadge';
import AppBottomSheet from '../components/ui/AppBottomSheet';
import { getSet, SETS, languageLabel, getTranslation, getExampleTranslation } from '../data/sets';
import { useLearning, getSetProgress } from '../store/learningStore';
import { speak } from '../utils/speech';
import { colors } from '../constants/colors';

export default function SetPage({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const store = useLearning();
  const set = getSet(route.params?.setId) || SETS[0];
  const { studied, total } = getSetProgress(store, set.id);
  const [previewWord, setPreviewWord] = useState(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [speechNote, setSpeechNote] = useState(false);

  const openWord = (w) => { setPreviewWord(w); setPreviewVisible(true); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.BACKGROUND }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <AppCard style={{ marginBottom: 22 }}>
          <View style={s.langRow}>
            <View style={s.tile}><Ionicons name={set.icon} size={22} color={colors.PRIMARY} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.langTitle}>Английский → {languageLabel(store.language)}</Text>
              <Text style={s.muted}>{set.level}</Text>
            </View>
          </View>
          <View style={s.studiedRow}>
            <Text style={s.muted}>Изучено</Text>
            <Text style={s.studiedValue}>{studied} / {total} слов</Text>
          </View>
          <View style={s.bar}><View style={[s.fill, { width: `${Math.round((studied / total) * 100)}%` }]} /></View>
        </AppCard>

        <Text style={s.section}>Слова в наборе</Text>
        <AppCard padded={false}>
          {set.words.map((w, i) => (
            <React.Fragment key={w.id}>
              <TouchableOpacity style={s.wordRow} activeOpacity={0.7} onPress={() => openWord(w)} accessibilityRole="button" accessibilityLabel={`Слово ${w.en}`}>
                <View style={s.num}><Text style={s.numText}>{String(i + 1).padStart(2, '0')}</Text></View>
                <Text style={s.word}>{w.en}</Text>
                <StatusBadge status={store.words[w.id] || 'pending'} size="sm" />
              </TouchableOpacity>
              {i < set.words.length - 1 && <View style={s.sep} />}
            </React.Fragment>
          ))}
        </AppCard>
      </ScrollView>

      <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <AppButton
          title={studied === total ? 'Повторить набор' : 'Начать тренировку'}
          size="lg" leftIcon="play"
          onPress={() => navigation.navigate('Learning', { setId: set.id })}
        />
      </View>

      <AppBottomSheet visible={previewVisible} onClose={() => setPreviewVisible(false)} title={previewWord?.en || ''}>
        {previewWord && (
          <View>
            <View style={s.previewMeta}>
              <StatusBadge status={store.words[previewWord.id] || 'pending'} size="sm" />
              <Text style={s.muted}>{previewWord.ipa}</Text>
            </View>
            <Text style={s.previewTranslation}>{getTranslation(previewWord, store.language)}</Text>
            <AppCard tone="muted" noBorder style={{ marginTop: 14 }}>
              <Text style={s.example}>{previewWord.ex}</Text>
              <Text style={s.exampleTr}>{getExampleTranslation(previewWord, store.language)}</Text>
            </AppCard>
            <AppButton
              title="Послушать" variant="secondary" leftIcon="volume-high-outline" style={{ marginTop: 14 }}
              onPress={() => { if (!speak(previewWord.en)) setSpeechNote(true); }}
            />
            {speechNote && <Text style={s.note}>Озвучка доступна в web-версии (на native — expo-speech).</Text>}
          </View>
        )}
      </AppBottomSheet>
    </View>
  );
}

const s = StyleSheet.create({
  langRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  tile: { width: 46, height: 46, borderRadius: 13, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' },
  langTitle: { fontSize: 15, fontWeight: '700', color: colors.PRIMARY_DEEP },
  muted: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 2 },
  studiedRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  studiedValue: { fontSize: 14, fontWeight: '700', color: colors.TEXT },
  bar: { height: 6, borderRadius: 6, backgroundColor: colors.BORDER, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.PRIMARY, borderRadius: 6 },
  section: { fontSize: 18, fontWeight: '700', color: colors.TEXT, marginBottom: 12 },
  wordRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13 },
  num: { width: 30, height: 24, borderRadius: 8, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  numText: { fontSize: 11, fontWeight: '700', color: colors.PRIMARY_DEEP },
  word: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.TEXT },
  sep: { height: 1, backgroundColor: colors.BORDER, marginLeft: 58 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.BACKGROUND, borderTopWidth: 1, borderTopColor: colors.BORDER },
  previewMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewTranslation: { fontSize: 28, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 10 },
  example: { fontSize: 15, fontWeight: '600', color: colors.TEXT },
  exampleTr: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 6 },
  note: { fontSize: 12, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 10 },
});