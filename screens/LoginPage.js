/**
 * screens/LoginPage.js — экран входа в простом стиле приложения.
 *
 * Использует общие примитивы: LogoLoader (знак + состояние проверки)
 * и PlaceholderButton (все кнопки), данные берёт из store/authStore,
 * который ходит в api/authApi.
 *
 * Без SVG, Animated, Animated.event, слушателей клавиатуры и таймеров:
 * обычный ScrollView + KeyboardAvoidingView и обычные TextInput.
 *
 * Демо-доступ: student / study2026
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogoLoader from '../components/LogoLoader';
import PlaceholderButton from '../components/PlaceholderButton';
import { colors } from '../constants/colors';
import { DEMO_CREDENTIALS, getState, requestReset, signIn, startSession } from '../store/authStore';

const TINT = '#E7EAFB';
const DANGER = '#D93A3F';
const DANGER_BG = '#FDECEC';
const SUCCESS = '#12B76A';
const SUCCESS_BG = '#E7F8F0';
const HIT = { top: 8, left: 8, bottom: 8, right: 8 };

/* ------------------------------ Поле ввода ------------------------------ */
function Field({ label, icon, error, secure, hidden, onToggle, inputRef, ...inputProps }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputBox, focused && styles.inputFocus, !!error && styles.inputError]}>
        <View style={styles.inputIcon} pointerEvents="none">
          <Ionicons name={icon} size={18} color={focused ? colors.PRIMARY : colors.TEXT_MUTED} />
        </View>
        <TextInput
          ref={inputRef}
          style={[styles.input, { paddingRight: secure ? 46 : 14 }]}
          placeholderTextColor={colors.TEXT_MUTED}
          selectionColor={colors.PRIMARY}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!!hidden}
          underlineColorAndroid="transparent"
          accessibilityLabel={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            onPress={onToggle}
            hitSlop={HIT}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Показать пароль' : 'Скрыть пароль'}
            style={({ pressed }) => [styles.eye, pressed && styles.dim]}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={colors.TEXT_MUTED} />
          </Pressable>
        ) : null}
      </View>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

/* -------------------------------- Экран -------------------------------- */
export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [login, setLogin] = useState(() => {
    const s = getState();
    return s.remember ? s.lastLogin : '';
  });
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);
  const [remember, setRemember] = useState(() => getState().remember !== false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const [resetLogin, setResetLogin] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const loginRef = useRef(null);
  const passRef = useRef(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const changeLogin = (t) => {
    setLogin(t);
    if (errors.login) setErrors((e) => ({ ...e, login: undefined }));
    if (formError) setFormError('');
  };

  const changePassword = (t) => {
    setPassword(t);
    if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
    if (formError) setFormError('');
  };

  const submit = async () => {
    if (loading) return;
    Keyboard.dismiss();
    const l = login.trim();
    const e = {};
    if (l.length < 3) e.login = 'Введите логин или e-mail — минимум 3 символа.';
    if (password.length < 6) e.password = 'Пароль — минимум 6 символов.';
    setErrors(e);
    if (Object.keys(e).length) {
      const target = e.login ? loginRef : passRef;
      if (target.current) target.current.focus();
      return;
    }
    setFormError('');
    setLoading(true);
    const res = await signIn({ login: l, password });
    if (!alive.current) return;
    setLoading(false);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    startSession(res.user, remember);
  };

  const fillDemo = () => {
    if (loading) return;
    setLogin(DEMO_CREDENTIALS.login);
    setPassword(DEMO_CREDENTIALS.password);
    setErrors({});
    setFormError('');
  };

  const openReset = () => {
    if (loading) return;
    setResetLogin(login);
    setResetError('');
    setResetSent(false);
    setMode('reset');
  };

  const backToLogin = () => {
    setMode('login');
    setResetSent(false);
    setResetError('');
  };

  const sendReset = async () => {
    if (resetLoading) return;
    Keyboard.dismiss();
    const l = resetLogin.trim();
    if (l.length < 3) {
      setResetError('Введите логин или e-mail — минимум 3 символа.');
      return;
    }
    setResetError('');
    setResetLoading(true);
    await requestReset(l);
    if (!alive.current) return;
    setResetLoading(false);
    setResetSent(true);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.wrap}>
            <View style={styles.header}>
              <LogoLoader size={64} loading={loading || resetLoading} />
              <Text style={styles.title}>{mode === 'login' ? 'Вход' : 'Сброс пароля'}</Text>
              <Text style={styles.subtitle}>
                {mode === 'login' ? 'Войдите, чтобы продолжить обучение' : 'Пришлём инструкцию на вашу почту'}
              </Text>
            </View>

            <View style={styles.card}>
              {mode === 'login' && (
                <View>
                  {!!formError && (
                    <View style={styles.banner} accessibilityLiveRegion="polite">
                      <Ionicons name="alert-circle" size={18} color={DANGER} />
                      <Text style={styles.bannerText}>{formError}</Text>
                    </View>
                  )}

                  <Field
                    label="Логин или e-mail"
                    icon="person-outline"
                    placeholder="student"
                    value={login}
                    onChangeText={changeLogin}
                    error={errors.login}
                    inputRef={loginRef}
                    editable={!loading}
                    autoComplete="username"
                    textContentType="username"
                    returnKeyType="next"
                    blurOnSubmit={false}
                    onSubmitEditing={() => passRef.current && passRef.current.focus()}
                    testID="login-input"
                  />

                  <Field
                    label="Пароль"
                    icon="lock-closed-outline"
                    placeholder="Минимум 6 символов"
                    value={password}
                    onChangeText={changePassword}
                    error={errors.password}
                    inputRef={passRef}
                    secure
                    hidden={hidden}
                    onToggle={() => setHidden((h) => !h)}
                    editable={!loading}
                    autoComplete="password"
                    textContentType="password"
                    returnKeyType="go"
                    onSubmitEditing={submit}
                    testID="password-input"
                  />

                  <View style={styles.row}>
                    <Pressable
                      onPress={() => setRemember((r) => !r)}
                      hitSlop={HIT}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: remember }}
                      style={({ pressed }) => [styles.check, pressed && styles.dim]}
                    >
                      <Ionicons
                        name={remember ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={remember ? colors.PRIMARY : colors.TEXT_MUTED}
                      />
                      <Text style={styles.checkLabel}>Запомнить меня</Text>
                    </Pressable>

                    <Pressable
                      onPress={openReset}
                      hitSlop={HIT}
                      accessibilityRole="button"
                      style={({ pressed }) => pressed && styles.dim}
                    >
                      <Text style={styles.link}>Забыли пароль?</Text>
                    </Pressable>
                  </View>

                  <PlaceholderButton
                    title="Войти"
                    loadingTitle="Проверяем…"
                    loading={loading}
                    onPress={submit}
                    icon="arrow-forward"
                    testID="submit-button"
                  />
                </View>
              )}

              {mode === 'reset' && !resetSent && (
                <View>
                  <Pressable
                    onPress={backToLogin}
                    hitSlop={HIT}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.back, pressed && styles.dim]}
                  >
                    <Ionicons name="chevron-back" size={16} color={colors.TEXT_MUTED} />
                    <Text style={styles.backText}>Ко входу</Text>
                  </Pressable>

                  <Field
                    label="Логин или e-mail"
                    icon="mail-outline"
                    placeholder="student"
                    value={resetLogin}
                    onChangeText={(t) => {
                      setResetLogin(t);
                      if (resetError) setResetError('');
                    }}
                    error={resetError}
                    editable={!resetLoading}
                    autoComplete="username"
                    textContentType="username"
                    returnKeyType="send"
                    onSubmitEditing={sendReset}
                    testID="reset-input"
                  />

                  <PlaceholderButton
                    title="Отправить инструкцию"
                    loadingTitle="Отправляем…"
                    loading={resetLoading}
                    onPress={sendReset}
                    icon="send-outline"
                  />
                  <Text style={styles.note}>Демо-режим: письмо имитируется локально.</Text>
                </View>
              )}

              {mode === 'reset' && resetSent && (
                <View style={styles.sent}>
                  <View style={styles.sentIcon}>
                    <Ionicons name="checkmark" size={26} color={SUCCESS} />
                  </View>
                  <Text style={styles.sentTitle}>Проверьте почту</Text>
                  <Text style={styles.sentText}>
                    Если аккаунт «{resetLogin.trim()}» существует, инструкция по сбросу уже в пути.
                  </Text>
                  <PlaceholderButton
                    title="Вернуться ко входу"
                    variant="light"
                    onPress={backToLogin}
                    style={{ marginTop: 18 }}
                  />
                </View>
              )}
            </View>

            {mode === 'login' && (
              <Pressable
                onPress={fillDemo}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Заполнить поля демо-доступом"
                style={({ pressed }) => [styles.demo, pressed && styles.dim]}
              >
                <View style={styles.demoIcon}>
                  <Ionicons name="key-outline" size={18} color={colors.PRIMARY} />
                </View>
                <View style={styles.demoText}>
                  <Text style={styles.demoTitle}>Демо-доступ</Text>
                  <Text style={styles.demoCreds} numberOfLines={1}>
                    {DEMO_CREDENTIALS.login} · {DEMO_CREDENTIALS.password}
                  </Text>
                </View>
                <Text style={styles.demoAction}>Заполнить</Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* -------------------------------- Стили -------------------------------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.BACKGROUND },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  wrap: { width: '100%', maxWidth: 420, alignSelf: 'center' },

  header: { alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: colors.TEXT, marginTop: 14 },
  subtitle: { fontSize: 14, lineHeight: 20, color: colors.TEXT_MUTED, marginTop: 6, textAlign: 'center' },

  card: { backgroundColor: colors.CARD, borderRadius: 16, padding: 16 },

  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.TEXT, marginBottom: 8 },
  inputBox: {
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.WHITE,
    borderWidth: 1,
    borderColor: colors.BORDER,
    justifyContent: 'center',
  },
  inputFocus: { borderColor: colors.PRIMARY },
  inputError: { borderColor: DANGER },
  inputIcon: { position: 'absolute', left: 14, top: 0, bottom: 0, justifyContent: 'center' },
  input: { height: '100%', paddingLeft: 42, paddingVertical: 0, fontSize: 16, color: colors.TEXT },
  eye: { position: 'absolute', right: 6, top: 0, bottom: 0, width: 40, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 12.5, lineHeight: 17, color: DANGER, marginTop: 6 },

  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 4 },
  check: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  checkLabel: { fontSize: 14, color: colors.TEXT, marginLeft: 8 },
  link: { fontSize: 14, fontWeight: '600', color: colors.PRIMARY, paddingVertical: 6, marginLeft: 'auto' },
  dim: { opacity: 0.6 },

  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: DANGER_BG,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  bannerText: { flex: 1, marginLeft: 10, fontSize: 13, lineHeight: 18, color: DANGER, fontWeight: '600' },

  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 14, paddingVertical: 4 },
  backText: { fontSize: 14, color: colors.TEXT_MUTED, marginLeft: 2 },
  note: { fontSize: 12, lineHeight: 17, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 12 },

  sent: { alignItems: 'center' },
  sentIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: SUCCESS_BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  sentTitle: { fontSize: 18, fontWeight: '700', color: colors.TEXT },
  sentText: { fontSize: 14, lineHeight: 20, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 8 },

  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  demoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: TINT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoText: { flex: 1, minWidth: 0, marginLeft: 12 },
  demoTitle: { fontSize: 15, fontWeight: '700', color: colors.TEXT },
  demoCreds: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 2 },
  demoAction: { fontSize: 13, fontWeight: '700', color: colors.PRIMARY, marginLeft: 8 },
});