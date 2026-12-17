/**
 * Шаг 4.2 — AppInput.
 * Фокус: рамка плавно окрашивается в colors.PRIMARY (Animated, 160 мс).
 * error: рамка colors.ERROR + сообщение мелким шрифтом под полем.
 * isPassword: глаз справа, локальный secureTextEntry.
 * multiline + numberOfLines — для заметок/описаний. ...restProps уходит в TextInput.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';

export default function AppInput({
  label, value, onChangeText, placeholder, error, icon,
  isPassword = false, keyboardType, multiline = false, numberOfLines,
  inputRef, style, editable = true, onFocus, onBlur, ...restProps
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => () => anim.stopAnimation(), [anim]);
  const animate = (to) =>
    Animated.timing(anim, { toValue: to, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();

  const borderColor = error
    ? colors.ERROR
    : anim.interpolate({ inputRange: [0, 1], outputRange: [colors.BORDER, colors.PRIMARY] });

  return (
    <View style={[s.wrap, style]}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <Animated.View style={[s.box, multiline && s.boxMulti, { borderColor }]}>
        {icon ? (
          <View style={[s.icon, multiline && { top: 14, bottom: undefined }]} pointerEvents="none">
            <Ionicons name={icon} size={18} color={error ? colors.ERROR : focused ? colors.PRIMARY : colors.TEXT_MUTED} />
          </View>
        ) : null}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.TEXT_MUTED}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          editable={editable}
          selectionColor={colors.PRIMARY}
          underlineColorAndroid="transparent"
          secureTextEntry={isPassword && hidden}
          accessibilityLabel={label || placeholder}
          {...restProps}
          onFocus={(e) => { setFocused(true); animate(1); onFocus && onFocus(e); }}
          onBlur={(e) => { setFocused(false); animate(0); onBlur && onBlur(e); }}
          style={[
            s.input,
            { paddingLeft: icon ? 42 : 14, paddingRight: isPassword ? 46 : 14 },
            multiline && s.inputMulti,
            !editable && { opacity: 0.6 },
          ]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Показать пароль' : 'Скрыть пароль'}
            style={({ pressed }) => [s.eye, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={colors.TEXT_MUTED} />
          </Pressable>
        ) : null}
      </Animated.View>
      {!!error && <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.TEXT, marginBottom: 8 },
  box: { minHeight: 50, borderRadius: 12, backgroundColor: colors.WHITE, borderWidth: 1, justifyContent: 'center' },
  boxMulti: { minHeight: 110 },
  icon: { position: 'absolute', left: 14, top: 0, bottom: 0, justifyContent: 'center' },
  input: { height: 48, fontSize: 16, color: colors.TEXT, paddingVertical: 0 },
  inputMulti: { height: 'auto', minHeight: 106, paddingVertical: 12, textAlignVertical: 'top' },
  eye: { position: 'absolute', right: 6, top: 0, bottom: 0, width: 40, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: 12.5, lineHeight: 17, color: colors.ERROR, marginTop: 6 },
});