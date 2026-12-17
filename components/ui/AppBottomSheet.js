/**
 * Шаг 4.4 — AppBottomSheet: стандартный Modal RN, без сторонних библиотек.
 * Анимированный backdrop 50%, выезд белого блока снизу с круглыми верхними
 * углами, шапка: grabber + заголовок + крестик. Тап по затемнению закрывает.
 * Анимации одноразовые, с остановкой при размонтировании — безопасно для повторов.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';

const NATIVE = Platform.OS !== 'web';

export default function AppBottomSheet({ visible, onClose, title, children, footer }) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE })
        .start(({ finished }) => { if (finished) setMounted(false); });
    }
    return () => progress.stopAnimation();
  }, [visible, progress]);

  if (!mounted) return null;
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [640, 0] });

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
        <Animated.View style={[s.sheet, { transform: [{ translateY }], paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={s.grabber} />
          <View style={s.header}>
            <Text style={s.title} numberOfLines={1}>{title}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Закрыть"
              style={({ pressed }) => [s.close, pressed && { opacity: 0.6 }]}
            >
              <Ionicons name="close" size={20} color={colors.TEXT_MUTED} />
            </Pressable>
          </View>
          <ScrollView style={s.body} contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false} bounces={false}>
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingTop: 8 }}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.WHITE, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingTop: 10, maxHeight: '82%',
    shadowColor: '#1B2C42', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: -6 }, elevation: 12,
  },
  grabber: { width: 44, height: 4, borderRadius: 2, backgroundColor: colors.BORDER, alignSelf: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.TEXT },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.CARD, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  body: { flexShrink: 1 },
});