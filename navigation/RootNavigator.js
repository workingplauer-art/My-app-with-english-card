
import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, Pressable, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import MainTabNavigator from './MainTabNavigator';
import SetPage from '../screens/SetPage';
import LearningPage from '../screens/LearningPage';
import ResultsPage from '../screens/ResultsPage';
import DailyGoalPage from '../screens/DailyGoalPage';
import WordDetailPage from '../screens/WordDetailPage';
import ProfilePage from '../screens/ProfilePage';
import LoginPage from '../screens/LoginPage';
import { useAuthStore, initAuth } from '../store/authStore';
import { loadBookings } from '../store/domainStore';
import { syncSavedWords } from '../store/dictionaryStore';
import { getSet } from '../data/sets';
import { colors } from '../constants/colors';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => { initAuth(); }, []);
  useEffect(() => {
    if (user) { loadBookings(); syncSavedWords(); }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    const check = () => useAuthStore.getState().checkSession();
    const timer = setInterval(() => { if (AppState.currentState === 'active') check(); }, 5000);
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [user?.id]);

  if (!initialized) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.BACKGROUND }}>
        <ActivityIndicator size="large" color={colors.PRIMARY} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={({ navigation }) => ({
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.BACKGROUND },
        headerStyle: { backgroundColor: colors.BACKGROUND },
        headerShadowVisible: false,
        headerBackVisible: false,
        headerTitleAlign: 'center',
        headerTitleStyle: { color: colors.PRIMARY, fontSize: 17, fontWeight: '700' },
        headerLeft: () => (
          <Pressable accessibilityRole="button" accessibilityLabel="Назад" hitSlop={12} style={{ padding: 4 }}
            onPress={() => { if (navigation.canGoBack()) navigation.goBack(); }}>
            <Ionicons name="chevron-back" size={26} color={colors.PRIMARY} />
          </Pressable>
        ),
      })}
    >
      {user ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="Set" component={SetPage} options={({ route }) => ({ title: getSet(route.params?.setId)?.title || 'Набор' })} />
          <Stack.Screen name="Learning" component={LearningPage} options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="Results" component={ResultsPage} options={{ title: 'Итоги тренировки', headerLeft: () => null, gestureEnabled: false }} />
          <Stack.Screen name="DailyGoal" component={DailyGoalPage} options={{ title: 'Дневная цель' }} />
          <Stack.Screen name="WordDetail" component={WordDetailPage} options={({ route }) => ({ title: route.params?.word || 'Слово' })} />
          <Stack.Screen name="Profile" component={ProfilePage} options={{ title: 'Профиль' }} />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginPage} options={{ headerShown: false, animation: 'fade' }} />
      )}
    </Stack.Navigator>
  );
}
