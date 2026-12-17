/**
 * Экран входа по скетчу: логотип Flashcards, e-mail, пароль, «Забыли пароль?»,
 * «Войти», разделитель ИЛИ, «Создать аккаунт», ссылка регистрации внизу.
 * Все поля — AppInput, все кнопки — AppButton. Демо: student@example.com / study2026.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import LogoLoader from '../components/LogoLoader';
import AppButton from '../components/ui/AppButton';
import AppInput from '../components/ui/AppInput';
import AppCard from '../components/ui/AppCard';
import { colors } from '../constants/colors';
import { DEMO_CREDENTIALS, requestReset, signIn, startSession } from '../store/authStore';
import { signUpRequest } from '../api/authApi';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // login | register | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const emailRef = useRef(null);
  const passRef = useRef(null);
  const nameRef = useRef(null);
  const alive = useRef(true);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const clearError = (key) => {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (formError) setFormError('');
  };
  const switchMode = (next) => { setMode(next); setErrors({}); setFormError(''); setResetSent(false); };

  const submitLogin = async () => {
    if (loading) return;
    Keyboard.dismiss();
    const e = {};
    if (!EMAIL_RE.test(email.trim())) e.email = 'Введите корректный e-mail.';
    if (password.length < 6) e.password = 'Пароль — минимум 6 символов.';
    setErrors(e);
    if (Object.keys(e).length) { (e.email ? emailRef : passRef).current?.focus(); return; }
    setFormError(''); setLoading(true);
    const res = await signIn({ login: email.trim(), password });
    if (!alive.current) return;
    setLoading(false);
    if (!res.ok) { setFormError(res.error); return; }
    startSession(res.user, true);
  };

  const submitRegister = async () => {
    if (loading) return;
    Keyboard.dismiss();
    const e = {};
    if (!name.trim()) e.name = 'Введите имя.';
    if (!EMAIL_RE.test(email.trim())) e.email = 'Введите корректный e-mail.';
    if (password.length < 6) e.password = 'Пароль — минимум 6 символов.';
    setErrors(e);
    if (Object.keys(e).length) { (e.name ? nameRef : e.email ? emailRef : passRef).current?.focus(); return; }
    setFormError(''); setLoading(true);
    const res = await signUpRequest({ name, email: email.trim(), password });
    if (!alive.current) return;
    setLoading(false);
    if (!res.ok) { setFormError(res.error); return; }
    startSession(res.user, true);
  };

  const submitReset = async () => {
    if (loading) return;
    Keyboard.dismiss();
    if (!EMAIL_RE.test(email.trim())) { setErrors({ email: 'Введите корректный e-mail.' }); return; }
    setErrors({}); setFormError(''); setLoading(true);
    await requestReset(email.trim());
    if (!alive.current) return;
    setLoading(false);
    setResetSent(true);
  };

  const fillDemo = () => {
    if (loading) return;
    setEmail(DEMO_CREDENTIALS.login);
    setPassword(DEMO_CREDENTIALS.password);
    setErrors({}); setFormError('');
  };

  const banner = !!formError && (
    <View style={s.banner} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={18} color={colors.ERROR} />
      <Text style={s.bannerText}>{formError}</Text>
    </View>
  );
  const backLink = (
    <Pressable onPress={() => switchMode('login')} hitSlop={8} accessibilityRole="button" style={s.back}>
      <Ionicons name="chevron-back" size={16} color={colors.TEXT_MUTED} />
      <Text style={s.backText}>Ко входу</Text>
    </Pressable>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.BACKGROUND }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
          <View style={s.wrap}>
            <View style={s.header}>
              <LogoLoader size={72} loading={loading} icon="albums" />
              <Text style={s.appName}>Flashcards</Text>
              <Text style={s.tagline}>Познавай слова каждый день</Text>
            </View>

            <AppCard style={{ padding: 18 }}>
              {mode === 'login' && (
                <View>
                  {banner}
                  <AppInput
                    label="Электронная почта" icon="mail-outline" placeholder="example@mail.ru"
                    value={email} onChangeText={(t) => { setEmail(t); clearError('email'); }}
                    error={errors.email} inputRef={emailRef} editable={!loading}
                    keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                    autoComplete="email" textContentType="emailAddress"
                    returnKeyType="next" blurOnSubmit={false}
                    onSubmitEditing={() => passRef.current?.focus()} testID="login-input"
                  />
                  <AppInput
                    label="Пароль" icon="lock-closed-outline" placeholder="Введите пароль" isPassword
                    value={password} onChangeText={(t) => { setPassword(t); clearError('password'); }}
                    error={errors.password} inputRef={passRef} editable={!loading}
                    autoCapitalize="none" autoComplete="password" textContentType="password"
                    returnKeyType="go" onSubmitEditing={submitLogin} testID="password-input"
                  />
                  <Pressable onPress={() => switchMode('reset')} hitSlop={8} accessibilityRole="button" style={s.forgot}>
                    <Text style={s.link}>Забыли пароль?</Text>
                  </Pressable>
                  <AppButton title="Войти" size="lg" loading={loading} onPress={submitLogin} testID="submit-button" />
                  <View style={s.divider}>
                    <View style={s.dividerLine} /><Text style={s.dividerText}>ИЛИ</Text><View style={s.dividerLine} />
                  </View>
                  <AppButton title="Создать аккаунт" size="lg" variant="outline" disabled={loading} onPress={() => switchMode('register')} />
                </View>
              )}

              {mode === 'register' && (
                <View>
                  {backLink}
                  <Text style={s.modeTitle}>Создать аккаунт</Text>
                  {banner}
                  <AppInput
                    label="Имя" icon="person-outline" placeholder="Как вас зовут?"
                    value={name} onChangeText={(t) => { setName(t); clearError('name'); }}
                    error={errors.name} inputRef={nameRef} editable={!loading}
                    returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => emailRef.current?.focus()}
                  />
                  <AppInput
                    label="Электронная почта" icon="mail-outline" placeholder="example@mail.ru"
                    value={email} onChangeText={(t) => { setEmail(t); clearError('email'); }}
                    error={errors.email} inputRef={emailRef} editable={!loading}
                    keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                    returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => passRef.current?.focus()}
                  />
                  <AppInput
                    label="Пароль" icon="lock-closed-outline" placeholder="Минимум 6 символов" isPassword
                    value={password} onChangeText={(t) => { setPassword(t); clearError('password'); }}
                    error={errors.password} inputRef={passRef} editable={!loading}
                    autoCapitalize="none" returnKeyType="go" onSubmitEditing={submitRegister}
                  />
                  <AppButton title="Создать аккаунт" size="lg" loading={loading} onPress={submitRegister} style={{ marginTop: 4 }} />
                  <Text style={s.note}>Демо-режим: аккаунт создаётся локально.</Text>
                </View>
              )}

              {mode === 'reset' && !resetSent && (
                <View>
                  {backLink}
                  <Text style={s.modeTitle}>Сброс пароля</Text>
                  <AppInput
                    label="Электронная почта" icon="mail-outline" placeholder="example@mail.ru"
                    value={email} onChangeText={(t) => { setEmail(t); clearError('email'); }}
                    error={errors.email} editable={!loading}
                    keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                    returnKeyType="send" onSubmitEditing={submitReset}
                  />
                  <AppButton title="Отправить инструкцию" size="lg" loading={loading} onPress={submitReset} rightIcon="send-outline" />
                  <Text style={s.note}>Демо-режим: письмо имитируется локально.</Text>
                </View>
              )}

              {mode === 'reset' && resetSent && (
                <View style={{ alignItems: 'center' }}>
                  <View style={s.sentIcon}><Ionicons name="checkmark" size={26} color={colors.MINT} /></View>
                  <Text style={s.modeTitle}>Проверьте почту</Text>
                  <Text style={s.note}>Если аккаунт «{email.trim()}» существует, инструкция по сбросу уже в пути.</Text>
                  <AppButton title="Вернуться ко входу" variant="outline" onPress={() => switchMode('login')} style={{ marginTop: 16 }} />
                </View>
              )}
            </AppCard>

            {mode === 'login' && (
              <>
                <Pressable onPress={fillDemo} disabled={loading} accessibilityRole="button" accessibilityLabel="Заполнить поля демо-доступом" style={({ pressed }) => [s.demo, pressed && { opacity: 0.7 }]}>
                  <View style={s.demoIcon}><Ionicons name="key-outline" size={18} color={colors.PRIMARY} /></View>
                  <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
                    <Text style={s.demoTitle}>Демо-доступ</Text>
                    <Text style={s.demoCreds} numberOfLines={1}>{DEMO_CREDENTIALS.login} · {DEMO_CREDENTIALS.password}</Text>
                  </View>
                  <Text style={s.link}>Заполнить</Text>
                </Pressable>
                <View style={s.footerRow}>
                  <Text style={s.footerText}>Нет аккаунта? </Text>
                  <Pressable onPress={() => switchMode('register')} hitSlop={8} accessibilityRole="button">
                    <Text style={s.link}>зарегистрируйтесь</Text>
                  </Pressable>
                </View>
              </>
            )}
            {mode === 'register' && (
              <View style={s.footerRow}>
                <Text style={s.footerText}>Уже есть аккаунт? </Text>
                <Pressable onPress={() => switchMode('login')} hitSlop={8} accessibilityRole="button">
                  <Text style={s.link}>войти</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  wrap: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  header: { alignItems: 'center', marginBottom: 20 },
  appName: { fontSize: 28, fontWeight: '800', color: colors.PRIMARY_DEEP, marginTop: 14 },
  tagline: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 4, textAlign: 'center' },
  modeTitle: { fontSize: 18, fontWeight: '700', color: colors.TEXT, marginBottom: 12, textAlign: 'center' },
  banner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.CORAL_SOFT, borderRadius: 12, padding: 12, marginBottom: 14 },
  bannerText: { flex: 1, marginLeft: 10, fontSize: 13, lineHeight: 18, color: colors.ERROR, fontWeight: '600' },
  forgot: { alignSelf: 'flex-end', marginBottom: 4, paddingVertical: 4 },
  link: { fontSize: 14, fontWeight: '600', color: colors.PRIMARY },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.BORDER },
  dividerText: { marginHorizontal: 12, fontSize: 12, fontWeight: '600', color: colors.TEXT_MUTED },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: 10, paddingVertical: 4 },
  backText: { fontSize: 14, color: colors.TEXT_MUTED, marginLeft: 2 },
  note: { fontSize: 12, lineHeight: 17, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 12 },
  sentIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.MINT_SOFT, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  demo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.CARD, borderRadius: 16, padding: 14, marginTop: 12 },
  demoIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' },
  demoTitle: { fontSize: 15, fontWeight: '700', color: colors.TEXT },
  demoCreds: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 2 },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  footerText: { fontSize: 14, color: colors.TEXT_MUTED },
});