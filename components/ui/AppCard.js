/**
 * Шаг 4.3 — AppCard: контейнер colors.SURFACE, радиус 16, мягкая тень, паддинг.
 * onPress передан -> карточка становится интерактивной (TouchableOpacity).
 */
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { colors } from '../../constants/colors';

const TONES = { surface: colors.SURFACE, muted: colors.CARD, soft: colors.PRIMARY_SOFT, dark: colors.NAVY };

export default function AppCard({ children, onPress, style, tone = 'surface', radius = 16, padded = true, noBorder = false }) {
  const body = [
    s.card,
    { backgroundColor: TONES[tone] || TONES.surface, borderRadius: radius, padding: padded ? 16 : 0 },
    (noBorder || tone === 'dark') && { borderWidth: 0 },
    style,
  ];
  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} accessibilityRole="button" style={body}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={body}>{children}</View>;
}

const s = StyleSheet.create({
  card: {
    borderWidth: 1, borderColor: colors.BORDER,
    shadowColor: '#2A3AA8', shadowOpacity: 0.06, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
});