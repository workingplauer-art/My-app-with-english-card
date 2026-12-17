/**
 * Шаг 4.4 — AppModal: подтверждение действий поверх затемнения 50%.
 * actions: [{ title, variant, onPress }] — окно закрывается перед действием.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from './AppButton';
import { colors } from '../../constants/colors';

const NATIVE = Platform.OS !== 'web';

export default function AppModal({
  visible, onClose, title, message,
  icon = 'alert-circle', iconColor = colors.PRIMARY, iconBg = colors.PRIMARY_SOFT,
  actions = [], children,
}) {
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE })
        .start(({ finished }) => { if (finished) setMounted(false); });
    }
    return () => progress.stopAnimation();
  }, [visible, progress]);

  if (!mounted) return null;
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });

  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <View style={s.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(35,36,44,0.5)' }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Закрыть окно"
          />
        </Animated.View>
        <Animated.View style={[s.card, { opacity: progress, transform: [{ scale }] }]}>
          <View style={[s.icon, { backgroundColor: iconBg }]}>
            <Ionicons name={icon} size={26} color={iconColor} />
          </View>
          <Text style={s.title}>{title}</Text>
          {!!message && <Text style={s.message}>{message}</Text>}
          {children}
          {actions.map((a) => (
            <AppButton
              key={a.title}
              title={a.title}
              variant={a.variant || 'primary'}
              style={{ marginTop: 12 }}
              onPress={() => { onClose(); a.onPress && a.onPress(); }}
            />
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: 24 },
  card: {
    width: '100%', maxWidth: 400, alignSelf: 'center',
    backgroundColor: colors.WHITE, borderRadius: 20, padding: 20, alignItems: 'center',
    shadowColor: '#1B2C42', shadowOpacity: 0.2, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', color: colors.TEXT, textAlign: 'center' },
  message: { fontSize: 14, lineHeight: 20, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 8 },
});