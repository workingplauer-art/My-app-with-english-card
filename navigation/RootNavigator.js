import React from 'react';
import { Pressable } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import MainTabNavigator from './MainTabNavigator';
import LearningPage from '../screens/LearningPage';
import ResultsPage from '../screens/ResultsPage';
import LoginPage from '../screens/LoginPage';
import { useAuth } from '../store/authStore';
import { colors } from '../constants/colors';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { user } = useAuth();

  return (
    <Stack.Navigator
      screenOptions={({ navigation }) => ({
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.BACKGROUND },
        headerStyle: { backgroundColor: colors.BACKGROUND },
        headerShadowVisible: false,
        headerBackVisible: false,
        headerTitle: '',
        headerLeft: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            onPress={() => {
              if (navigation.canGoBack()) navigation.goBack();
            }}
          >
            <Ionicons name="arrow-back" size={26} color={colors.PRIMARY} />
          </Pressable>
        ),
      })}
    >
      {user ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="Learning" component={LearningPage} />
          <Stack.Screen name="Results" component={ResultsPage} />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginPage} options={{ headerShown: false, animation: 'fade' }} />
      )}
    </Stack.Navigator>
  );
}