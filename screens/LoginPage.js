import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore, DEMO_CREDENTIALS } from '../store/authStore';
import { isApiConfigured } from '../lib/apiClient';
import { Banner, Btn, Field } from '../components/club/Kit';
import { colors } from '../constants/colors';
const EMAIL_RE = /^\S+@\S+\.\S+$/;
export default function LoginPage() {
  const auth = useAuthStore();
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(auth.lastEmail || '');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const switchMode = (m) => { setMode(m); setErrors({}); auth.clearError(); };
  const validate = () => {
    const e = {};
    if (!EMAIL_RE.test(email.trim())) e.email = 'Введите корректную почту.';
    if (mode !== 'reset') { if (password.length < 6) e.password = 'Пароль — минимум 6 символов.'; }
    if (mode === 'signup') { if (name.trim().length < 2) e.name = 'Введите имя (от 2 символов).'; if (repeat !== password) e.repeat = 'Пароли не совпадают.'; }
    setErrors(e); return Object.keys(e).length === 0;
  };
  const submit = async () => {
    if (!validate()) return;
    if (mode === 'signin') await auth.signIn({ email, password });
    else if (mode === 'signup') await auth.signUp({ name, email, password });
    else await auth.resetPassword(email);
  };
  const title = mode === 'signup' ? 'Создать аккаунт' : mode === 'reset' ? 'Сброс пароля' : 'С возвращением';
  const sub = mode === 'signup' ? 'Профиль, заявки и сохранённые слова будут храниться на сервере' : mode === 'reset' ? 'Восстановление пароля пока не подключено' : 'Войдите, чтобы продолжить обучение';
  return (
    <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.brand}>
          <View style={s.logo}><Ionicons name="chatbubbles" size={30} color={colors.PRIMARY} /></View>
          <Text style={s.app}>Разговорный клуб</Text>
          <Text style={s.tagline}>Английский · встречи с носителями</Text>
        </View>
        {!isApiConfigured && (
          <View style={{ marginBottom: 16 }}>
            <Banner tone="warn" text="Сервер не подключён. Заполните .env: EXPO_PUBLIC_API_URL и перезапустите Expo с флагом -c." />
          </View>
        )}
        <View style={s.card}>
          {mode !== 'reset' && (
            <View style={s.tabs}>
              {[['signin', 'Вход'], ['signup', 'Регистрация']].map(([key, label]) => (
                <TouchableOpacity key={key} style={[s.tab, mode === key && s.tabActive]} onPress={() => switchMode(key)} accessibilityRole="tab" accessibilityState={{ selected: mode === key }}>
                  <Text style={[s.tabText, mode === key && s.tabTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <Text style={s.title}>{title}</Text>
          <Text style={s.sub}>{sub}</Text>
          {!!auth.error && <View style={{ marginBottom: 14 }}><Banner tone="error" text={auth.error} /></View>}
          {!!auth.notice && <View style={{ marginBottom: 14 }}><Banner tone="ok" text={auth.notice} /></View>}
          {mode === 'signup' && (<Field label="Имя" value={name} onChangeText={setName} placeholder="Как к вам обращаться" error={errors.name} autoCapitalize="words" />)}
          <Field label="Почта" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" error={errors.email} />
          {mode !== 'reset' && (
            <Field label="Пароль" value={password} onChangeText={setPassword} placeholder="Минимум 6 символов" autoCapitalize="none" error={errors.password} secureTextEntry={!show}
              right={<TouchableOpacity onPress={() => setShow((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Показать пароль"><Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.TEXT_MUTED} /></TouchableOpacity>} />
          )}
          {mode === 'signup' && (<Field label="Повторите пароль" value={repeat} onChangeText={setRepeat} placeholder="Ещё раз" autoCapitalize="none" error={errors.repeat} secureTextEntry={!show} />)}
          <Btn title={mode === 'signup' ? 'Зарегистрироваться' : mode === 'reset' ? 'Проверить возможность сброса' : 'Войти'} onPress={submit} busy={auth.busy} icon={mode === 'reset' ? 'mail-outline' : 'log-in-outline'} />
          {mode === 'signin' && (<TouchableOpacity onPress={() => switchMode('reset')} style={s.link} accessibilityRole="button"><Text style={s.linkText}>Забыли пароль?</Text></TouchableOpacity>)}
          {mode === 'reset' && (<TouchableOpacity onPress={() => switchMode('signin')} style={s.link} accessibilityRole="button"><Text style={s.linkText}>Вернуться ко входу</Text></TouchableOpacity>)}
        </View>
        <View style={s.demoBox}>
          <Text style={s.demoTitle}>Быстрый просмотр</Text>
          <Text style={s.demoText}>Общий тестовый аккаунт. Вход с нескольких устройств одновременно разрешён; выход завершает только текущую сессию.</Text>
          <Btn title="Войти в демо-аккаунт" variant="secondary" icon="flash-outline" onPress={() => auth.demoSignIn()} busy={auth.busy} style={{ marginTop: 12 }} />
          <Text style={s.demoCreds}>{DEMO_CREDENTIALS.login} · {DEMO_CREDENTIALS.password}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.BACKGROUND }, content: { paddingHorizontal: 24, paddingTop: 56, paddingBottom: 40 },
  brand: { alignItems: 'center', marginBottom: 26 }, logo: { width: 68, height: 68, borderRadius: 22, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }, app: { fontSize: 23, fontWeight: '800', color: colors.PRIMARY_DEEP }, tagline: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 4 },
  card: { backgroundColor: colors.WHITE, borderRadius: 20, borderWidth: 1, borderColor: colors.BORDER, padding: 20 },
  tabs: { flexDirection: 'row', backgroundColor: colors.CARD, borderRadius: 12, padding: 4, marginBottom: 20 }, tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' }, tabActive: { backgroundColor: colors.WHITE }, tabText: { fontSize: 14, fontWeight: '700', color: colors.TEXT_MUTED }, tabTextActive: { color: colors.PRIMARY_DEEP },
  title: { fontSize: 22, fontWeight: '800', color: colors.TEXT }, sub: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 6, marginBottom: 20, lineHeight: 20 }, link: { alignItems: 'center', marginTop: 16 }, linkText: { fontSize: 14, fontWeight: '700', color: colors.PRIMARY },
  demoBox: { marginTop: 20, backgroundColor: colors.CARD, borderRadius: 18, padding: 18 }, demoTitle: { fontSize: 15, fontWeight: '800', color: colors.TEXT }, demoText: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 6, lineHeight: 19 }, demoCreds: { fontSize: 12, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 10 },
});