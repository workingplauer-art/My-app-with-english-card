
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';
import { useDomainStore, selectCounts } from '../store/domainStore';
import { useDictionaryStore } from '../store/dictionaryStore';
import { Avatar, Btn, Card, Chip, Field, Section, Stepper, Banner, LEVELS } from '../components/club/Kit';
import { colors } from '../constants/colors';
import { API_URL, isApiConfigured } from '../lib/apiClient';

export default function ProfilePage() {
  const auth = useAuthStore();
  const domain = useDomainStore();
  const dict = useDictionaryStore();
  const counts = selectCounts(domain);
  const user = auth.user || {};

  const [name, setName] = useState(user.name || '');
  const [level, setLevel] = useState(user.level || 'A2');
  const [goal, setGoal] = useState(user.dailyGoal || 5);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const res = await auth.updateProfile({ name, level, dailyGoal: goal });
    setSaving(false);
    if (!res.ok) Alert.alert('Ошибка', res.error);
  };

  const doSignOut = () => {
    Alert.alert('Выход', domain.queue.length ? 'Есть неотправленные заявки. При выходе локальная очередь будет удалена. Выйти?' : 'Вы уверены, что хотите выйти?', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Выйти', style: 'destructive', onPress: () => auth.signOut() },
    ]);
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        <Avatar name={user.name} size={80} />
        <Text style={s.email}>{user.email || '—'}</Text>
      </View>

      {!isApiConfigured && (<View style={{ marginBottom: 16 }}><Banner tone="warn" text="Сервер не подключён. Проверьте .env" /></View>)}

      <Section title="Личные данные">
        <Card>
          <Field label="Имя" value={name} onChangeText={setName} />
          <View style={{ marginBottom: 14 }}>
            <Text style={s.label}>Уровень английского</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{LEVELS.map((l) => (<Chip key={l} label={l} active={level === l} onPress={() => setLevel(l)} small />))}</View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={s.label}>Дневная цель (слов)</Text>
            <Stepper value={goal} onChange={setGoal} min={1} max={50} />
          </View>
          <Btn title="Сохранить изменения" onPress={save} busy={saving || auth.busy} style={{ marginTop: 16 }} />
        </Card>
      </Section>

      <Section title="Статистика">
        <View style={s.statsGrid}>
          <Card style={s.statCard}><Text style={s.statNum}>{counts.all}</Text><Text style={s.statLabel}>Заявок</Text></Card>
          <Card style={s.statCard}><Text style={s.statNum}>{counts.confirmed}</Text><Text style={s.statLabel}>Подтв.</Text></Card>
          <Card style={s.statCard}><Text style={s.statNum}>{dict.saved.length}</Text><Text style={s.statLabel}>Слов</Text></Card>
        </View>
      </Section>

      <Section title="Сервер">
        <Card tone="soft">
          <View style={s.serverRow}>
            <Ionicons name={domain.online ? 'cloud-done' : 'cloud-offline'} size={20} color={domain.online ? colors.PRIMARY : colors.CORAL_INK} />
            <Text style={s.serverText}>{domain.online ? 'Подключено' : 'Нет связи'}</Text>
          </View>
          <Text style={s.serverUrl} numberOfLines={1}>{API_URL || 'не задан'}</Text>
          {domain.lastSyncAt && <Text style={s.serverSync}>Синхронизация: {new Date(domain.lastSyncAt).toLocaleTimeString('ru-RU')}</Text>}
        </Card>
      </Section>

      <Btn title="Выйти из аккаунта" variant="danger" icon="log-out-outline" onPress={doSignOut} style={{ marginTop: 8, marginBottom: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.BACKGROUND },
  content: { padding: 20, paddingTop: 24 },
  header: { alignItems: 'center', marginBottom: 24 },
  email: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 12 },
  label: { fontSize: 13, fontWeight: '700', color: colors.TEXT_MUTED, marginBottom: 8 },
  statsGrid: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statNum: { fontSize: 24, fontWeight: '800', color: colors.PRIMARY_DEEP },
  statLabel: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 4 },
  serverRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  serverText: { fontSize: 15, fontWeight: '700', color: colors.TEXT },
  serverUrl: { fontSize: 12, color: colors.TEXT_MUTED },
  serverSync: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 8 },
});
