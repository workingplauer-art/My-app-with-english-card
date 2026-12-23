
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import HomePage from '../screens/HomePage';
import CardsPage from '../screens/CardsPage';
import DictionaryPage from '../screens/DictionaryPage';
import BookingsPage from '../screens/BookingsPage';
import StatisticsPage from '../screens/StatisticsPage';
import SettingsPage from '../screens/SettingsPage';
import SignOutButton from '../components/SignOutButton';
import ConnectionBanner from '../components/ConnectionBanner';
import { colors } from '../constants/colors';

const Tab = createBottomTabNavigator();
const icons = {
  Home: ['home', 'home-outline'],
  Cards: ['layers', 'layers-outline'],
  Dictionary: ['book', 'book-outline'],
  Club: ['people', 'people-outline'],
  Statistics: ['stats-chart', 'stats-chart-outline'],
  Settings: ['settings', 'settings-outline'],
};

export default function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.BACKGROUND }}>
      <ConnectionBanner />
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
          tabBarLabelStyle: { fontSize: 10 },
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={icons[route.name][focused ? 0 : 1]} size={size > 22 ? 22 : size} color={color} />
          ),
        })}
      >
        <Tab.Screen name="Home" component={HomePage} options={{ title: 'Главная' }} />
        <Tab.Screen name="Cards" component={CardsPage} options={{ title: 'Карточки' }} />
        <Tab.Screen name="Dictionary" component={DictionaryPage} options={{ title: 'Словарь' }} />
        <Tab.Screen name="Club" component={BookingsPage} options={{ title: 'Клуб' }} />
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
            headerRight: () => <SignOutButton />,
          }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}
