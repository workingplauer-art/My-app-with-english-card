/**
 * components/LogoLoader.js — знак приложения в стиле экранов:
 * светлая плитка с иконкой. При loading показывает спиннер вместо иконки,
 * поэтому состояние проверки логина видно и в шапке.
 *
 * Без анимационных циклов и таймеров — безопасно для повторных рендеров.
 */
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

const TINT = '#E7EAFB';

export default function LogoLoader({ size = 64, loading = false, icon = 'school' }) {
  const box = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.28),
  };

  return (
    <View
      style={[styles.tile, box]}
      accessibilityRole="image"
      accessibilityLabel={loading ? 'Загрузка' : 'Логотип приложения'}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.PRIMARY} />
      ) : (
        <Ionicons name={icon} size={Math.round(size * 0.44)} color={colors.PRIMARY} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: TINT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});