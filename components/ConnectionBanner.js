
import React, { useEffect } from 'react';
import { Alert, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useDomainStore, syncBookings } from '../store/domainStore';
import { syncSavedWords } from '../store/dictionaryStore';
import { useAuthStore } from '../store/authStore';
import { Banner } from './club/Kit';

export default function ConnectionBanner() {
  const online = useDomainStore((s) => s.online);
  const pending = useDomainStore((s) => s.queue.length);
  const saving = useDomainStore((s) => s.saving);
  const error = useDomainStore((s) => s.error);
  const setOnline = useDomainStore((s) => s.setOnline);

  useEffect(() => {
    const apply = (state) => {
      const up = !!state.isConnected && state.isInternetReachable !== false;
      setOnline(up);
      if (up) {
        useAuthStore.getState().checkSession();
        if (useDomainStore.getState().queue.length) syncBookings();
        syncSavedWords();
      }
    };
    NetInfo.fetch().then(apply);
    return NetInfo.addEventListener(apply);
  }, [setOnline]);

  if (online && !pending) return null;
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
      {!online ? (
        <Banner tone="warn" text={pending ? `Офлайн · ${pending} изменений ждут отправки` : 'Офлайн · показаны сохранённые данные'} />
      ) : error && pending ? (
        <Banner tone="error" text={error} action="Сбросить очередь" onAction={() => Alert.alert('Несохранённые изменения', 'Удалить локальную очередь и загрузить данные сервера?', [{ text: 'Отмена', style: 'cancel' }, { text: 'Сбросить', style: 'destructive', onPress: () => useDomainStore.getState().discardQueue() }])} />
      ) : (
        <Banner tone="info" icon="sync-outline" text={`Отправляем ${pending} изменений…`} action={saving ? undefined : 'Отправить'} onAction={() => syncBookings()} />
      )}
    </View>
  );
}
