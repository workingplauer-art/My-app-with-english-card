/**
 * components/PlaceholderButton.js — стандартная кнопка приложения.
 *
 *   variant: 'primary' | 'light' | 'soft' | 'danger'
 *   size:    'md' | 'sm'
 *   icon / iconLeft — имя Ionicons, loading + loadingTitle, disabled,
 *   fullWidth (по умолчанию true), style, testID.
 *
 * Плоский стиль без теней и анимаций: отклик — прозрачность при нажатии
 * и спиннер в состоянии загрузки.
 */
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

const TINT = '#E7EAFB';
const DANGER = '#D93A3F';
const DANGER_BG = '#FDECEC';

const VARIANTS = {
  primary: { bg: colors.PRIMARY, fg: colors.WHITE, border: colors.PRIMARY },
  light: { bg: colors.WHITE, fg: colors.PRIMARY, border: colors.BORDER },
  soft: { bg: TINT, fg: colors.PRIMARY, border: TINT },
  danger: { bg: DANGER_BG, fg: DANGER, border: DANGER_BG },
};

const SIZES = {
  md: { height: 50, radius: 12, font: 16, icon: 16, pad: 16 },
  sm: { height: 38, radius: 10, font: 14, icon: 15, pad: 12 },
};

export default function PlaceholderButton({
  title,
  onPress,
  loading = false,
  loadingTitle,
  disabled = false,
  variant = 'primary',
  size = 'md',
  icon,
  iconLeft,
  fullWidth = true,
  style,
  testID,
  accessibilityLabel,
  accessibilityHint,
}) {
  const tone = VARIANTS[variant] || VARIANTS.primary;
  const metrics = SIZES[size] || SIZES.md;
  const inactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height: metrics.height,
          borderRadius: metrics.radius,
          backgroundColor: tone.bg,
          borderColor: tone.border,
          paddingHorizontal: metrics.pad,
        },
        fullWidth ? styles.full : styles.inline,
        pressed && !inactive && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone.fg} style={styles.spinner} />
      ) : iconLeft ? (
        <Ionicons name={iconLeft} size={metrics.icon} color={tone.fg} style={styles.iconLeft} />
      ) : null}

      <Text style={[styles.text, { color: tone.fg, fontSize: metrics.font }]} numberOfLines={1}>
        {loading ? loadingTitle || title : title}
      </Text>

      {!loading && icon ? (
        <Ionicons name={icon} size={metrics.icon} color={tone.fg} style={styles.iconRight} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: 12,
  },
  full: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
  text: { fontWeight: '700' },
  spinner: { marginRight: 10 },
  iconLeft: { marginRight: 8 },
  iconRight: { marginLeft: 8 },
});