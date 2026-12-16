/**
 * components/SignOutButton.js — выход из аккаунта с двухшаговым подтверждением
 * (работает и на native, и на web, без Alert). Размещается в шапке вкладки
 * «Настройки» в MainTabNavigator.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import authStore from '../store/authStore';
import { colors } from '../constants/colors';

export default function SignOutButton() {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const press = () => {
    if (!armed) {
      setArmed(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setArmed(false);
    authStore.signOut();
  };

  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={armed ? 'Подтвердить выход из аккаунта' : 'Выйти из аккаунта'}
      hitSlop={8}
      style={({ pressed }) => [
        styles.btn,
        armed ? styles.btnArmed : styles.btnIdle,
        pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
      ]}
    >
      <Ionicons name="log-out-outline" size={16} color={armed ? colors.WHITE : colors.CORAL_INK} />
      <Text style={[styles.text, { color: armed ? colors.WHITE : colors.CORAL_INK }]}>
        {armed ? 'Точно выйти?' : 'Выйти'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
    marginRight: 16,
  },
  btnIdle: { backgroundColor: colors.CORAL_SOFT, borderColor: 'rgba(229,72,77,0.35)' },
  btnArmed: { backgroundColor: colors.CORAL, borderColor: colors.CORAL },
  text: { marginLeft: 6, fontSize: 13, fontWeight: '700' },
});