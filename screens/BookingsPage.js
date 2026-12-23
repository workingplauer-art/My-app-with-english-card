
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDomainStore, selectVisible, selectCounts, loadBookings, refreshBookings, addBooking, updateBooking, deleteBooking, changeBookingStatus, undoDeleteBooking, seedDemoBookings } from '../store/domainStore';
import { useAuthStore } from '../store/authStore';
import { Avatar, Banner, Btn, Card, Chip, Empty, PriorityTag, Skeleton, StatusBadge, STATUS, PRIORITY, LEVELS, fmtDate, fmtTime, fmtFull, Field, Stepper, Section, k as kit } from '../components/club/Kit';
import { colors } from '../constants/colors';

const SORTS = [['date_desc', 'Новые', 'arrow-down'], ['date_asc', 'Старые', 'arrow-up'], ['priority', 'Приоритет', 'flag'], ['name', 'Имя', 'person']];
const PRIORITIES = [['all', 'Все'], ['high', 'Высокий'], ['normal', 'Обычный'], ['low', 'Низкий']];
const STATUSES = [['all', 'Все'], ['new', 'Новые'], ['confirmed', 'Подтв.'], ['attended', 'Посещ.'], ['cancelled', 'Отмен.']];

export default function BookingsPage({ navigation }) {
  const s = useDomainStore();
  const user = useAuthStore((st) => st.user);
  const visible = selectVisible(s);
  const counts = selectCounts(s);
  const [detail, setDetail] = useState(null);
  const [edit, setEdit] = useState(null);

  useEffect(() => { loadBookings(); }, []);
  const openEdit = (item) => setEdit(item || 'new');

  return (
    <View style={st.wrap}>
      <View style={st.header}>
        <View style={st.titleRow}>
          <Text style={st.title}>Клуб</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={st.avatarBtn} accessibilityRole="button"><Avatar name={user?.name} size={36} /></TouchableOpacity>
        </View>
        <Text style={st.sub}>{counts.all} заявок · {counts.new} новых</Text>
        <View style={st.searchRow}>
          <Ionicons name="search" size={20} color={colors.TEXT_MUTED} />
          <TextInput style={st.searchInput} value={s.query} onChangeText={s.setQuery} placeholder="Поиск по имени, теме, городу…" placeholderTextColor={colors.TEXT_MUTED} autoCapitalize="none" />
          {!!s.query && <TouchableOpacity onPress={() => s.setQuery('')} hitSlop={10}><Ionicons name="close-circle" size={20} color={colors.TEXT_MUTED} /></TouchableOpacity>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.chipsRow} contentContainerStyle={st.chipsContent}>
          {STATUSES.map(([key, label]) => (<Chip key={key} label={label} active={s.statusFilter === key} onPress={() => s.setStatusFilter(key)} count={key === 'all' ? counts.all : counts[key]} small />))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.chipsRow} contentContainerStyle={st.chipsContent}>
          {SORTS.map(([key, label, icon]) => (<Chip key={key} label={label} icon={icon} active={s.sort === key} onPress={() => s.setSort(key)} small />))}
          <View style={st.divider} />
          {PRIORITIES.map(([key, label]) => (<Chip key={key} label={label} active={s.priorityFilter === key} onPress={() => s.setPriorityFilter(key)} small />))}
        </ScrollView>
      </View>

      {s.error && <View style={st.bannerWrap}><Banner tone="error" text={s.error} action="Повторить" onAction={() => s.refresh()} /></View>}

      {s.loading && !s.refreshing ? (
        <View style={st.listContent}><Skeleton /></View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[st.listContent, visible.length === 0 && { flexGrow: 1, justifyContent: 'center' }]}
          refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={refreshBookings} tintColor={colors.PRIMARY} colors={[colors.PRIMARY]} />}
          ListEmptyComponent={
            <Empty title="Пока нет заявок" text="Создайте первую встречу или загрузите демо-данные для тестирования.">
              <Btn title="Создать заявку" icon="add" onPress={() => openEdit('new')} />
              {!s.seeded && <Btn title="Загрузить 35 демо-заявок" variant="outline" icon="cloud-download" onPress={seedDemoBookings} busy={s.saving} />}
            </Empty>
          }
          renderItem={({ item }) => (
            <Card style={st.itemCard} onPress={() => setDetail(item)}>
              <View style={st.itemRow}>
                <Avatar name={item.client?.name} uri={item.photos?.[0]} size={46} />
                <View style={st.itemInfo}>
                  <Text style={st.itemTopic} numberOfLines={1}>{item.topic}</Text>
                  <Text style={st.itemName} numberOfLines={1}>{item.client?.name || 'Без имени'}</Text>
                  <View style={st.itemMeta}>
                    <Ionicons name="calendar-outline" size={13} color={colors.TEXT_MUTED} />
                    <Text style={st.itemMetaText}>{fmtDate(item.scheduledAt)}, {fmtTime(item.scheduledAt)}</Text>
                    <Ionicons name="location-outline" size={13} color={colors.TEXT_MUTED} style={{ marginLeft: 8 }} />
                    <Text style={st.itemMetaText} numberOfLines={1}>{item.address?.city || '—'}</Text>
                  </View>
                </View>
                <View style={st.itemBadges}><StatusBadge status={item.status} size="sm" /><PriorityTag priority={item.priority} /></View>
              </View>
            </Card>
          )}
        />
      )}

      <TouchableOpacity style={st.fab} onPress={() => openEdit('new')} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Создать заявку">
        <Ionicons name="add" size={28} color={colors.WHITE} />
      </TouchableOpacity>

      {s.undo && (
        <View style={st.snackbar}>
          <Text style={st.snackText}>Заявка удалена</Text>
          <TouchableOpacity onPress={undoDeleteBooking} hitSlop={10}><Text style={st.snackAction}>Вернуть</Text></TouchableOpacity>
        </View>
      )}

      <Modal visible={!!detail} animationType="slide" transparent onRequestClose={() => setDetail(null)}>
        <View style={st.modalOverlay}>
          <View style={st.modalSheet}>{detail && <DetailView item={detail} onClose={() => setDetail(null)} onEdit={() => { setEdit(detail); setDetail(null); }} />}</View>
        </View>
      </Modal>

      <Modal visible={!!edit} animationType="slide" transparent onRequestClose={() => setEdit(null)}>
        <View style={st.modalOverlay}>
          <View style={[st.modalSheet, { height: '92%' }]}>{edit && <EditView item={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}</View>
        </View>
      </Modal>
    </View>
  );
}

function DetailView({ item, onClose, onEdit }) {
  const s = useDomainStore();
  const cur = s.items.find((x) => x.id === item.id) || item;
  const openLink = (url) => { if (url) Linking.openURL(url).catch(() => {}); };
  const tel = cur.client?.phone ? `tel:${cur.client.phone.replace(/\D/g, '')}` : '';
  const mail = cur.client?.email ? `mailto:${cur.client.email}` : '';
  const tg = cur.client?.telegram ? `https://t.me/${cur.client.telegram.replace('@', '')}` : '';
  const map = cur.geo?.lat && cur.geo?.lng ? `https://www.google.com/maps/search/?api=1&query=${cur.geo.lat},${cur.geo.lng}` : '';

  return (
    <View style={{ flex: 1 }}>
      <View style={st.modalHeader}>
        <Text style={st.modalTitle} numberOfLines={1}>{cur.topic}</Text>
        <TouchableOpacity onPress={onClose} hitSlop={10}><Ionicons name="close" size={24} color={colors.TEXT_MUTED} /></TouchableOpacity>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={st.modalContent} showsVerticalScrollIndicator={false}>
        <View style={st.detailHero}><StatusBadge status={cur.status} /><PriorityTag priority={cur.priority} /><Text style={st.detailLevel}>{cur.level}</Text></View>

        <Section title="Клиент">
          <Card tone="soft">
            <View style={st.contactRow}>
              <Avatar name={cur.client?.name} uri={cur.photos?.[0]} size={56} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={st.contactName}>{cur.client?.name || '—'}</Text>
                <Text style={st.contactSub}>{cur.client?.email || 'Нет почты'}</Text>
              </View>
            </View>
            <View style={st.contactActions}>
              {!!tel && <TouchableOpacity style={st.contactBtn} onPress={() => openLink(tel)} accessibilityRole="button"><Ionicons name="call" size={18} color={colors.PRIMARY} /><Text style={st.contactBtnText}>Позвонить</Text></TouchableOpacity>}
              {!!mail && <TouchableOpacity style={st.contactBtn} onPress={() => openLink(mail)} accessibilityRole="button"><Ionicons name="mail" size={18} color={colors.PRIMARY} /><Text style={st.contactBtnText}>Почта</Text></TouchableOpacity>}
              {!!tg && <TouchableOpacity style={st.contactBtn} onPress={() => openLink(tg)} accessibilityRole="button"><Ionicons name="logo-telegram" size={18} color={colors.PRIMARY} /><Text style={st.contactBtnText}>Telegram</Text></TouchableOpacity>}
            </View>
          </Card>
        </Section>

        <Section title="Место и время">
          <Card tone="soft">
            <View style={st.infoRow}><Ionicons name="calendar" size={18} color={colors.PRIMARY} /><Text style={st.infoText}>{fmtFull(cur.scheduledAt)}</Text></View>
            <View style={st.infoRow}><Ionicons name="location" size={18} color={colors.PRIMARY} /><View style={{ flex: 1 }}><Text style={st.infoText}>{cur.address?.venue || '—'}</Text><Text style={st.infoSub}>{cur.address?.street}, {cur.address?.city}</Text></View></View>
            {!!map && <TouchableOpacity style={st.mapBtn} onPress={() => openLink(map)} accessibilityRole="button"><Ionicons name="map" size={16} color={colors.WHITE} /><Text style={st.mapBtnText}>Открыть на карте</Text></TouchableOpacity>}
            <View style={st.infoRow}><Ionicons name="people" size={18} color={colors.PRIMARY} /><Text style={st.infoText}>{cur.seats} мест</Text></View>
          </Card>
        </Section>

        {!!cur.notes && (<Section title="Заметки"><Card tone="soft"><Text style={st.notesText}>{cur.notes}</Text></Card></Section>)}

        <Section title="Сменить статус">
          <View style={st.statusChips}>
            {Object.entries(STATUS).map(([key, val]) => (
              <TouchableOpacity key={key} style={[st.statusChip, cur.status === key && { backgroundColor: val.bg, borderColor: val.ink }]} onPress={async () => { const r = await changeBookingStatus(cur.id, key); if (!r.ok) Alert.alert('Ошибка', r.error); }} activeOpacity={0.7} accessibilityRole="button">
                <Ionicons name={val.icon} size={14} color={cur.status === key ? val.ink : colors.TEXT_MUTED} />
                <Text style={[st.statusChipText, { color: cur.status === key ? val.ink : colors.TEXT_MUTED }]}>{val.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        <Section title="История">
          <View style={st.timeline}>
            {(cur.statusHistory || []).map((h, i) => (
              <View key={i} style={st.timelineItem}>
                <View style={st.timelineDot} />
                {i < cur.statusHistory.length - 1 && <View style={st.timelineLine} />}
                <View style={{ flex: 1, marginLeft: 12, marginBottom: 16 }}>
                  <Text style={st.timelineStatus}>{STATUS[h.status]?.label || h.status}</Text>
                  <Text style={st.timelineDate}>{fmtFull(h.at)}</Text>
                  {!!h.comment && <Text style={st.timelineComment}>{h.comment}</Text>}
                </View>
              </View>
            ))}
          </View>
        </Section>
      </ScrollView>
      <View style={st.modalFooter}>
        <Btn title="Редактировать" variant="outline" icon="create" onPress={onEdit} style={{ flex: 1 }} />
        <Btn title="Удалить" variant="danger" icon="trash" onPress={() => { const r = deleteBooking(cur.id); if (r.ok) onClose(); else Alert.alert('Ошибка', r.error); }} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function localDate(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function localTime(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function EditView({ item, onClose }) {
  const isNew = !item;
  const [form, setForm] = useState(item ? { ...item, date: localDate(new Date(item.scheduledAt)), time: localTime(new Date(item.scheduledAt)) } : { topic: '', level: 'A2', date: localDate(new Date()), time: '19:00', client: { name: '', phone: '', email: '', telegram: '' }, address: { city: 'Москва', street: '', venue: '' }, geo: { lat: 55.7558, lng: 37.6173 }, priority: 'normal', seats: 4, notes: '', photos: [] });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const setClient = (key, val) => setForm((f) => ({ ...f, client: { ...f.client, [key]: val } }));
  const setAddress = (key, val) => setForm((f) => ({ ...f, address: { ...f.address, [key]: val } }));
  const setGeo = (key, val) => setForm((f) => ({ ...f, geo: { ...f.geo, [key]: val } }));

  const validate = () => {
    const e = {};
    if (form.topic.trim().length < 2) e.topic = 'Минимум 2 символа';
    if (form.client.name.trim().length < 2) e.name = 'Укажите имя';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) e.date = 'Формат ГГГГ-ММ-ДД';
    if (!/^\d{2}:\d{2}$/.test(form.time || '')) e.time = 'Формат ЧЧ:ММ';
    const chosen = new Date(`${form.date}T${form.time}:00`);
    if (Number.isNaN(chosen.getTime()) || localDate(chosen) !== form.date || localTime(chosen) !== form.time) {
      e.date = 'Проверьте дату и время';
    }
    setErrors(e); return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setBusy(true);
    const payload = { ...form, scheduledAt: new Date(`${form.date}T${form.time}:00`).toISOString(), photos: form.photos.filter(Boolean) };
    const res = isNew ? await addBooking(payload) : await updateBooking(item.id, payload);
    setBusy(false);
    if (res.ok) onClose(); else Alert.alert('Ошибка', res.error);
  };

  const quickDate = (days) => { const d = new Date(); d.setDate(d.getDate() + days); set('date', localDate(d)); set('time', '19:00'); };

  return (
    <View style={{ flex: 1 }}>
      <View style={st.modalHeader}>
        <Text style={st.modalTitle}>{isNew ? 'Новая заявка' : 'Редактирование'}</Text>
        <TouchableOpacity onPress={onClose} hitSlop={10}><Ionicons name="close" size={24} color={colors.TEXT_MUTED} /></TouchableOpacity>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={st.modalContent} keyboardShouldPersistTaps="handled">
        <Section title="Основное">
          <Field label="Тема встречи *" value={form.topic} onChangeText={(v) => set('topic', v)} placeholder="Например: Travel English" error={errors.topic} />
          <View style={{ marginBottom: 14 }}>
            <Text style={kit.label}>Уровень</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>{LEVELS.map((l) => (<Chip key={l} label={l} active={form.level === l} onPress={() => set('level', l)} small />))}</View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Field label="Дата *" value={form.date} onChangeText={(v) => set('date', v)} placeholder="2026-12-25" error={errors.date} /></View>
            <View style={{ flex: 1 }}><Field label="Время *" value={form.time} onChangeText={(v) => set('time', v)} placeholder="19:00" error={errors.time} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            <Chip label="Сегодня" onPress={() => quickDate(0)} small /><Chip label="Завтра" onPress={() => quickDate(1)} small /><Chip label="+7 дней" onPress={() => quickDate(7)} small />
          </View>
        </Section>

        <Section title="Клиент">
          <Field label="Имя *" value={form.client.name} onChangeText={(v) => setClient('name', v)} placeholder="Иван Иванов" error={errors.name} />
          <Field label="Телефон" value={form.client.phone} onChangeText={(v) => setClient('phone', v)} placeholder="+7 999 000-00-00" keyboardType="phone-pad" />
          <Field label="Email" value={form.client.email} onChangeText={(v) => setClient('email', v)} placeholder="ivan@example.com" keyboardType="email-address" autoCapitalize="none" />
          <Field label="Telegram" value={form.client.telegram} onChangeText={(v) => setClient('telegram', v)} placeholder="@username" autoCapitalize="none" />
        </Section>

        <Section title="Место">
          <Field label="Город" value={form.address.city} onChangeText={(v) => setAddress('city', v)} placeholder="Москва" />
          <Field label="Улица" value={form.address.street} onChangeText={(v) => setAddress('street', v)} placeholder="ул. Тверская, 1" />
          <Field label="Площадка" value={form.address.venue} onChangeText={(v) => setAddress('venue', v)} placeholder="Антикафе" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Field label="Широта" value={String(form.geo.lat)} onChangeText={(v) => setGeo('lat', parseFloat(v) || 0)} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><Field label="Долгота" value={String(form.geo.lng)} onChangeText={(v) => setGeo('lng', parseFloat(v) || 0)} keyboardType="numeric" /></View>
          </View>
        </Section>

        <Section title="Дополнительно">
          <View style={{ marginBottom: 14 }}>
            <Text style={kit.label}>Приоритет</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>{Object.entries(PRIORITY).map(([key, val]) => (<Chip key={key} label={val.label} active={form.priority === key} ink={val.ink} onPress={() => set('priority', key)} small />))}</View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Text style={kit.label}>Количество мест</Text>
            <Stepper value={form.seats} onChange={(v) => set('seats', v)} />
          </View>
          <Field label="Заметки" value={form.notes} onChangeText={(v) => set('notes', v)} placeholder="Комментарий для администратора" multiline />
          <Field label="Фото (URL)" value={form.photos[0] || ''} onChangeText={(v) => set('photos', [v, form.photos[1]].filter(Boolean))} placeholder="https://..." autoCapitalize="none" />
        </Section>
      </ScrollView>
      <View style={st.modalFooter}>
        <Btn title="Отмена" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
        <Btn title={isNew ? 'Создать' : 'Сохранить'} onPress={save} busy={busy} style={{ flex: 2 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.BACKGROUND },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, backgroundColor: colors.BACKGROUND },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '800', color: colors.PRIMARY_DEEP },
  avatarBtn: { padding: 4 },
  sub: { fontSize: 14, color: colors.TEXT_MUTED, marginBottom: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.WHITE, borderRadius: 12, paddingHorizontal: 12, height: 46, borderWidth: 1, borderColor: colors.BORDER, marginBottom: 12, gap: 8 },
  searchInput: { flex: 1, fontSize: 15, color: colors.TEXT, padding: 0 },
  chipsRow: { marginBottom: 8 }, chipsContent: { gap: 8, paddingRight: 16 },
  divider: { width: 1, height: 24, backgroundColor: colors.BORDER, marginHorizontal: 4 },
  bannerWrap: { paddingHorizontal: 16, marginBottom: 8 },
  listContent: { padding: 16, paddingBottom: 100 },
  itemCard: { marginBottom: 12, padding: 14 },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemTopic: { fontSize: 16, fontWeight: '700', color: colors.TEXT, marginBottom: 2 },
  itemName: { fontSize: 14, color: colors.TEXT_MUTED, marginBottom: 6 },
  itemMeta: { flexDirection: 'row', alignItems: 'center' },
  itemMetaText: { fontSize: 12, color: colors.TEXT_MUTED, marginLeft: 4 },
  itemBadges: { alignItems: 'flex-end', gap: 6 },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.PRIMARY, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: colors.PRIMARY, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  snackbar: { position: 'absolute', bottom: 24, left: 16, right: 16, backgroundColor: colors.TEXT, borderRadius: 12, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 5 },
  snackText: { color: colors.WHITE, fontSize: 14, fontWeight: '600' },
  snackAction: { color: colors.PRIMARY_SOFT, fontSize: 14, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.BACKGROUND, borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '85%', overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.BORDER },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.TEXT, flex: 1, marginRight: 12 },
  modalContent: { padding: 20, paddingBottom: 100 },
  modalFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.WHITE, padding: 16, borderTopWidth: 1, borderTopColor: colors.BORDER, flexDirection: 'row', gap: 12 },
  detailHero: { flexDirection: 'row', gap: 8, marginBottom: 20, alignItems: 'center' },
  detailLevel: { fontSize: 14, fontWeight: '700', color: colors.PRIMARY, backgroundColor: colors.PRIMARY_SOFT, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  contactRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  contactName: { fontSize: 18, fontWeight: '700', color: colors.TEXT },
  contactSub: { fontSize: 14, color: colors.TEXT_MUTED, marginTop: 2 },
  contactActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  contactBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.PRIMARY_SOFT, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  contactBtnText: { fontSize: 13, fontWeight: '600', color: colors.PRIMARY },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  infoText: { fontSize: 15, color: colors.TEXT, fontWeight: '600' },
  infoSub: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 2 },
  mapBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.PRIMARY, paddingVertical: 10, borderRadius: 8, marginBottom: 12 },
  mapBtnText: { color: colors.WHITE, fontSize: 14, fontWeight: '700' },
  notesText: { fontSize: 14, color: colors.TEXT, lineHeight: 20 },
  statusChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.BORDER, borderRadius: 100, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.WHITE },
  statusChipText: { fontSize: 13, fontWeight: '700' },
  timeline: { paddingLeft: 8 },
  timelineItem: { flexDirection: 'row' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.PRIMARY, marginTop: 4, zIndex: 1 },
  timelineLine: { position: 'absolute', left: 5, top: 16, bottom: 0, width: 2, backgroundColor: colors.BORDER },
  timelineStatus: { fontSize: 14, fontWeight: '700', color: colors.TEXT },
  timelineDate: { fontSize: 12, color: colors.TEXT_MUTED, marginTop: 2 },
  timelineComment: { fontSize: 13, color: colors.TEXT_MUTED, marginTop: 4, fontStyle: 'italic' },
});
