import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import ProfileBanner from '../components/ProfileBanner';

export default function HomePage() {
  return (
    <View style={styles.container}>
      <ProfileBanner />
      <Text style={styles.text}>Главная страница</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#FFFFFF' },
  text: { fontSize: 18, fontWeight: '600' },
});
