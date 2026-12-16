import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { colors } from '../constants/colors';

export default function LearningPage({ navigation, route }) {
  return (
    <View style={s.container}>
      <Text style={s.title}>Learning</Text>
      <Text style={s.muted}>{route?.params?.categoryTitle ?? 'Basic words'}</Text>
      <View style={s.card}>
        <Text style={s.title}>Hello</Text>
        <Text style={s.muted}>A common greeting</Text>
      </View>
      <Pressable style={s.button}
        onPress={() => navigation?.replace('Results')}>
        <Text style={s.buttonText}>Finish demo</Text>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: colors.BACKGROUND },
  title: { fontSize: 28, fontWeight: '500', color: colors.TEXT, textAlign: 'center' },
  muted: { fontSize: 16, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 12 },
  card: { marginVertical: 28, padding: 24, minHeight: 200, justifyContent: 'center',
    backgroundColor: colors.CARD, borderRadius: 18, borderWidth: 1, borderColor: colors.BORDER },
  button: { backgroundColor: colors.PRIMARY, padding: 14, borderRadius: 12 },
  buttonText: { color: colors.WHITE, fontSize: 18, textAlign: 'center' },
});