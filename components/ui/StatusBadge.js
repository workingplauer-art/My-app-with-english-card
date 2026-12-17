/**
 * Шаг 4.3 — StatusBadge: pill (borderRadius 100), жирный шрифт 11–12.
 * getStatusConfig(status) -> { label, fg, bg }. label можно переопределить пропом.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/colors';

const CONFIG = {
  pending:     { label: 'Новое',     fg: colors.TEXT_MUTED,  bg: colors.CARD },
  in_progress: { label: 'Учится',    fg: colors.AMBER_INK,   bg: colors.AMBER_SOFT },
  completed:   { label: 'Изучено',   fg: colors.MINT_INK,    bg: colors.MINT_SOFT },
  cancelled:   { label: 'Отложено',  fg: colors.CORAL_INK,   bg: colors.CORAL_SOFT },
  info:        { label: 'Инфо',      fg: colors.PRIMARY_DEEP,bg: colors.PRIMARY_SOFT },
  warning:     { label: 'Повторить', fg: colors.AMBER_INK,   bg: colors.AMBER_SOFT },
  neutral:     { label: '—',         fg: colors.TEXT_MUTED,  bg: colors.CARD },
};

export function getStatusConfig(status) {
  return CONFIG[status] || CONFIG.neutral;
}

export default function StatusBadge({ status = 'pending', label, size = 'md', uppercase = false, style }) {
  const c = getStatusConfig(status);
  const sm = size === 'sm';
  return (
    <View style={[s.badge, { backgroundColor: c.bg, paddingHorizontal: sm ? 8 : 10, paddingVertical: sm ? 3 : 5 }, style]}>
      <Text
        style={[s.text, { color: c.fg, fontSize: sm ? 11 : 12 }, uppercase && { textTransform: 'uppercase', letterSpacing: 0.6 }]}
        numberOfLines={1}
      >
        {label ?? c.label}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { borderRadius: 100, alignSelf: 'flex-start', overflow: 'hidden' },
  text: { fontWeight: '700' },
});