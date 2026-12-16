import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import HomePage from '../screens/HomePage';
import CardsPage from '../screens/CardsPage';
import StatisticsPage from '../screens/StatisticsPage';
import SettingsPage from '../screens/SettingsPage';
import { signOut } from '../store/authStore';
import { colors } from '../constants/colors';

const Tab = createBottomTabNavigator();
const DANGER = '#D93A3F';

const icons = {
  Home: ['home', 'home-outline'],
  Cards: ['layers', 'layers-outline'],
  Statistics: ['stats-chart', 'stats-chart-outline'],
  Settings: ['settings', 'settings-outline'],
};

/* Выход в два шага: работает и на native, и на web (без Alert). */
function LogoutButton() {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const press = () => {
    if (!armed) {
      setArmed(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setArmed(false), 3000);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setArmed(false);
    signOut();
  };

  return (
    <Pressable
      onPress={press}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={armed ? 'Подтвердить выход из аккаунта' : 'Выйти из аккаунта'}
      style={({ pressed }) => [styles.logout, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name="log-out-outline" size={16} color={DANGER} />
      <Text style={styles.logoutText}>{armed ? 'Точно выйти?' : 'Выйти'}</Text>
    </Pressable>
  );
}

export default function MainTabNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.BACKGROUND }}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.PRIMARY,
          tabBarInactiveTintColor: colors.TEXT_MUTED,
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingBottom: 8 + insets.bottom,
            paddingTop: 8,
            backgroundColor: colors.WHITE,
            borderTopColor: colors.BORDER,
            borderTopWidth: 1,
            elevation: 3,
          },
          tabBarLabelStyle: { fontSize: 11 },
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={icons[route.name][focused ? 0 : 1]} size={size} color={color} />
          ),
        })}
      >
        <Tab.Screen name="Home" component={HomePage} options={{ title: 'Главная' }} />
        <Tab.Screen name="Cards" component={CardsPage} options={{ title: 'Карточки' }} />
        <Tab.Screen name="Statistics" component={StatisticsPage} options={{ title: 'Статистика' }} />
        <Tab.Screen
          name="Settings"
          component={SettingsPage}
          options={{
            title: 'Настройки',
            headerShown: true,
            headerTitle: '',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.BACKGROUND },
            headerRight: () => <LogoutButton />,
          }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  logout: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, marginRight: 16 },
  logoutText: { marginLeft: 6, fontSize: 14, fontWeight: '600', color: DANGER },
});