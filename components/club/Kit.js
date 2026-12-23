
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';

export const T = { mintInk: '#0E9F6E', mintSoft: '#E7F8F0', scrim: 'rgba(20,22,40,0.55)', shadow: 'rgba(30,35,80,0.16)' };
export const STATUS = { new: { label: 'Новая', ink: colors.PRIMARY, bg: colors.PRIMARY_SOFT, icon: 'sparkles-outline' }, confirmed: { label: 'Подтверждена', ink: colors.AMBER_INK, bg: colors.AMBER_SOFT, icon: 'checkmark-circle-outline' }, attended: { label: 'Посещена', ink: T.mintInk, bg: T.mintSoft, icon: 'trophy-outline' }, cancelled: { label: 'Отменена', ink: colors.CORAL_INK, bg: colors.CORAL_SOFT, icon: 'close-circle-outline' } };
export const PRIORITY = { high: { label: 'Высокий', ink: colors.CORAL_INK, bg: colors.CORAL_SOFT }, normal: { label: 'Обычный', ink: colors.PRIMARY, bg: colors.PRIMARY_SOFT }, low: { label: 'Низкий', ink: colors.TEXT_MUTED, bg: colors.CARD } };
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
export function fmtDate(iso) { const d = new Date(iso); if (Number.isNaN(d.getTime())) return '—'; return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' }); }
export function fmtTime(iso) { const d = new Date(iso); if (Number.isNaN(d.getTime())) return ''; return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
export function fmtFull(iso) { const d = new Date(iso); if (Number.isNaN(d.getTime())) return '—'; return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })}, ${fmtTime(iso)}`; }

export function Card({ children, style, onPress, tone = 'surface' }) {
  const bg = tone === 'soft' ? colors.CARD : colors.WHITE;
  const body = <View style={[k.card, { backgroundColor: bg }, style]}>{children}</View>;
  if (!onPress) return body;
  return <TouchableOpacity activeOpacity={0.75} onPress={onPress} accessibilityRole="button">{body}</TouchableOpacity>;
}
export function Section({ title, right, children, style }) {
  return (<View style={[{ marginBottom: 18 }, style]}>{(title || right) && (<View style={k.sectionHead}><Text style={k.sectionTitle}>{title}</Text>{right}</View>)}{children}</View>);
}
export function Chip({ label, active, onPress, ink, bg, icon, count, small }) {
  const color = active ? (ink || colors.WHITE) : (ink || colors.TEXT); const background = active ? (ink || colors.PRIMARY) : (bg || colors.CARD);
  return (<TouchableOpacity activeOpacity={0.75} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }} style={[k.chip, small && { paddingVertical: 6, paddingHorizontal: 11 }, { backgroundColor: background }]}>{icon && <Ionicons name={icon} size={13} color={active ? colors.WHITE : color} />}<Text style={[k.chipText, small && { fontSize: 12 }, { color: active ? colors.WHITE : color }]}>{label}</Text>{count !== undefined && (<View style={[k.chipCount, { backgroundColor: active ? 'rgba(255,255,255,0.25)' : colors.WHITE }]}><Text style={[k.chipCountText, { color: active ? colors.WHITE : colors.TEXT_MUTED }]}>{count}</Text></View>)}</TouchableOpacity>);
}
export function StatusBadge({ status, size = 'md' }) { const st = STATUS[status] || STATUS.new; return (<View style={[k.badge, { backgroundColor: st.bg }, size === 'sm' && { paddingVertical: 3, paddingHorizontal: 8 }]}><Ionicons name={st.icon} size={size === 'sm' ? 11 : 13} color={st.ink} /><Text style={[k.badgeText, { color: st.ink }, size === 'sm' && { fontSize: 11 }]}>{st.label}</Text></View>); }
export function PriorityTag({ priority }) { const p = PRIORITY[priority] || PRIORITY.normal; return (<View style={[k.badge, { backgroundColor: p.bg }]}><View style={[k.dot, { backgroundColor: p.ink }]} /><Text style={[k.badgeText, { color: p.ink }]}>{p.label}</Text></View>); }
export function Avatar({ name, uri, size = 46, radius }) {
  const [failed, setFailed] = React.useState(false); const r = radius ?? size / 2;
  if (uri && !failed) return <Image source={{ uri }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: r, backgroundColor: colors.CARD }} />;
  return (<View style={[k.avatar, { width: size, height: size, borderRadius: r }]}><Text style={[k.avatarText, { fontSize: Math.round(size * 0.36) }]}>{initials(name)}</Text></View>);
}
export function Btn({ title, onPress, variant = 'primary', icon, busy, disabled, style, small }) {
  const palette = { primary: { bg: colors.PRIMARY, ink: colors.WHITE, border: colors.PRIMARY }, secondary: { bg: colors.PRIMARY_SOFT, ink: colors.PRIMARY_DEEP, border: colors.PRIMARY_SOFT }, outline: { bg: 'transparent', ink: colors.PRIMARY, border: colors.BORDER }, danger: { bg: colors.CORAL_SOFT, ink: colors.CORAL_INK, border: colors.CORAL_SOFT }, ghost: { bg: colors.CARD, ink: colors.TEXT, border: colors.CARD } }[variant];
  const off = disabled || busy;
  return (<TouchableOpacity activeOpacity={0.8} onPress={off ? undefined : onPress} accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }} style={[k.btn, small && { height: 42 }, { backgroundColor: palette.bg, borderColor: palette.border }, off && { opacity: 0.55 }, style]}>{busy ? <ActivityIndicator size="small" color={palette.ink} /> : (<>{icon && <Ionicons name={icon} size={17} color={palette.ink} />}<Text style={[k.btnText, small && { fontSize: 14 }, { color: palette.ink }]}>{title}</Text></>)}</TouchableOpacity>);
}
export function Field({ label, value, onChangeText, placeholder, error, keyboardType, multiline, autoCapitalize = 'sentences', hint, right, secureTextEntry = false }) {
  return (<View style={{ marginBottom: 14 }}>{!!label && <Text style={k.label}>{label}</Text>}<View style={[k.inputWrap, multiline && { height: 96, alignItems: 'flex-start' }, !!error && { borderColor: colors.CORAL_INK }]}><TextInput style={[k.input, multiline && { height: 84, textAlignVertical: 'top', paddingTop: 12 }]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.TEXT_MUTED} keyboardType={keyboardType} multiline={multiline} autoCapitalize={autoCapitalize} autoCorrect={false} secureTextEntry={secureTextEntry} />{right}</View>{!!error && <Text style={k.err}>{error}</Text>}{!error && !!hint && <Text style={k.hint}>{hint}</Text>}</View>);
}
export function Stepper({ value, onChange, min = 1, max = 20, suffix = '' }) {
  return (<View style={k.stepper}><TouchableOpacity style={k.stepBtn} onPress={() => onChange(Math.max(min, value - 1))} accessibilityRole="button" accessibilityLabel="Уменьшить"><Ionicons name="remove" size={20} color={colors.PRIMARY} /></TouchableOpacity><Text style={k.stepValue}>{value}{suffix}</Text><TouchableOpacity style={k.stepBtn} onPress={() => onChange(Math.min(max, value + 1))} accessibilityRole="button" accessibilityLabel="Увеличить"><Ionicons name="add" size={20} color={colors.PRIMARY} /></TouchableOpacity></View>);
}
export function Empty({ icon = 'file-tray-outline', title, text, children }) {
  return (<View style={k.empty}><View style={k.emptyIcon}><Ionicons name={icon} size={30} color={colors.PRIMARY} /></View><Text style={k.emptyTitle}>{title}</Text>{!!text && <Text style={k.emptyText}>{text}</Text>}<View style={{ marginTop: 18, gap: 10, alignSelf: 'stretch' }}>{children}</View></View>);
}
export function Skeleton() {
  const a = useRef(new Animated.Value(0.45)).current;
  useEffect(() => { const loop = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(a, { toValue: 0.45, duration: 700, useNativeDriver: true })])); loop.start(); return () => loop.stop(); }, [a]);
  return (<View style={{ gap: 12 }}>{[0, 1, 2, 3].map((i) => (<Animated.View key={i} style={[k.skel, { opacity: a }]}><View style={k.skelAvatar} /><View style={{ flex: 1, gap: 8 }}><View style={[k.skelLine, { width: '55%' }]} /><View style={[k.skelLine, { width: '80%', height: 10 }]} /><View style={[k.skelLine, { width: '35%', height: 10 }]} /></View></Animated.View>))}</View>);
}
export function Banner({ tone = 'error', icon, text, action, onAction }) {
  const map = { error: { bg: colors.CORAL_SOFT, ink: colors.CORAL_INK, i: 'alert-circle' }, warn: { bg: colors.AMBER_SOFT, ink: colors.AMBER_INK, i: 'cloud-offline-outline' }, info: { bg: colors.PRIMARY_SOFT, ink: colors.PRIMARY_DEEP, i: 'information-circle' }, ok: { bg: T.mintSoft, ink: T.mintInk, i: 'checkmark-circle' } }[tone];
  return (<View style={[k.banner, { backgroundColor: map.bg }]}><Ionicons name={icon || map.i} size={17} color={map.ink} /><Text style={[k.bannerText, { color: map.ink }]}>{text}</Text>{!!action && (<TouchableOpacity onPress={onAction} accessibilityRole="button" hitSlop={8}><Text style={[k.bannerAction, { color: map.ink }]}>{action}</Text></TouchableOpacity>)}</View>);
}

export const k = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.BORDER }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }, sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.TEXT },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 100, paddingHorizontal: 14, paddingVertical: 8 }, chipText: { fontSize: 13, fontWeight: '700' }, chipCount: { borderRadius: 100, minWidth: 20, paddingHorizontal: 6, paddingVertical: 1, alignItems: 'center' }, chipCountText: { fontSize: 11, fontWeight: '800' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 100, paddingHorizontal: 10, paddingVertical: 5 }, badgeText: { fontSize: 12, fontWeight: '700' }, dot: { width: 7, height: 7, borderRadius: 4 },
  avatar: { backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center' }, avatarText: { fontWeight: '800', color: colors.PRIMARY_DEEP },
  btn: { height: 50, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 }, btnText: { fontSize: 15, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700', color: colors.TEXT_MUTED, marginBottom: 7 }, inputWrap: { minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.BORDER, backgroundColor: colors.WHITE, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }, input: { flex: 1, fontSize: 16, color: colors.TEXT, paddingVertical: 12 }, err: { fontSize: 12, color: colors.CORAL_INK, marginTop: 6, fontWeight: '600' }, hint: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.CARD, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6, alignSelf: 'flex-start' }, stepBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.WHITE, alignItems: 'center', justifyContent: 'center' }, stepValue: { fontSize: 17, fontWeight: '800', color: colors.PRIMARY_DEEP, minWidth: 46, textAlign: 'center' },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 12 }, emptyIcon: { width: 76, height: 76, borderRadius: 22, backgroundColor: colors.PRIMARY_SOFT, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }, emptyTitle: { fontSize: 19, fontWeight: '800', color: colors.TEXT, textAlign: 'center' }, emptyText: { fontSize: 14, color: colors.TEXT_MUTED, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  skel: { flexDirection: 'row', gap: 14, backgroundColor: colors.WHITE, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.BORDER }, skelAvatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.CARD }, skelLine: { height: 13, borderRadius: 6, backgroundColor: colors.CARD },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11 }, bannerText: { flex: 1, fontSize: 13, fontWeight: '600' }, bannerAction: { fontSize: 13, fontWeight: '800', textDecorationLine: 'underline' },
});
export default { Card, Section, Chip, StatusBadge, PriorityTag, Avatar, Btn, Field, Stepper, Empty, Skeleton, Banner };
