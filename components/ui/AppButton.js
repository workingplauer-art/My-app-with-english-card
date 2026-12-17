/**
 * Шаг 4.1 — AppButton.
 * variant: primary | secondary | outline | danger; size: sm | md | lg.
 * loading: блокирует нажатия, скрывает текст и иконки, показывает спиннер
 * контрастного цвета. disabled: opacity 0.5 + блокировка onPress.
 */
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';

const VARIANTS = {
  primary:   { bg: colors.PRIMARY,      fg: colors.WHITE,        border: colors.PRIMARY },
  secondary: { bg: colors.PRIMARY_SOFT, fg: colors.PRIMARY_DEEP, border: colors.PRIMARY_SOFT },
  outline:   { bg: colors.WHITE,        fg: colors.PRIMARY,      border: colors.BORDER },
  danger:    { bg: colors.ERROR,        fg: colors.WHITE,        border: colors.ERROR },
};
const SIZES = {
  sm: { h: 38, r: 10, f: 14, i: 15, p: 12 },
  md: { h: 50, r: 12, f: 16, i: 17, p: 16 },
  lg: { h: 56, r: 14, f: 17, i: 19, p: 20 },
};

export default function AppButton({
  title, onPress, variant = 'primary', size = 'md',
  loading = false, disabled = false,
  leftIcon, rightIcon, fullWidth = true, style,
  testID, accessibilityLabel, accessibilityHint,
}) {
  const tone = VARIANTS[variant] || VARIANTS.primary;
  const m = SIZES[size] || SIZES.md;
  const blocked = disabled || loading;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => [
        s.base,
        { height: m.h, borderRadius: m.r, backgroundColor: tone.bg, borderColor: tone.border, paddingHorizontal: m.p },
        fullWidth ? s.full : s.inline,
        pressed && !blocked && s.pressed,
        disabled && s.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone.fg} />
      ) : (
        <>
          {leftIcon ? <Ionicons name={leftIcon} size={m.i} color={tone.fg} style={s.left} /> : null}
          <Text style={[s.text, { color: tone.fg, fontSize: m.f }]} numberOfLines={1}>{title}</Text>
          {rightIcon ? <Ionicons name={rightIcon} size={m.i} color={tone.fg} style={s.right} /> : null}
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  full: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  text: { fontWeight: '700' },
  left: { marginRight: 8 },
  right: { marginLeft: 8 },
});