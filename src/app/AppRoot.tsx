import React from 'react';
import { StatusBar, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../features/auth/AuthProvider';
import AuthScreen from '../features/auth/AuthScreen';
import SquadScreen from '../features/squad/SquadScreen';
import PlayersScreen from '../features/players/PlayersScreen';
import PointsScreen from '../features/points/PointsScreen';
import LeagueScreen from '../features/league/LeagueScreen';
import RulesScreen from '../features/rules/RulesScreen';
import { Masthead } from '../components/Masthead';
import { Loading, Txt, ToastHost } from '../components/ui';
import { useTheme } from '../theme/useTheme';
import { font } from '../theme/tokens';

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });
const Tab = createBottomTabNavigator();

function Tabs() {
  const t = useTheme();
  const { session } = useAuth();
  return (
    <Tab.Navigator
      key={session!.user.id}
      screenOptions={{
        header: () => <Masthead />,
        tabBarActiveTintColor: t.ink, tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line },
        tabBarLabelStyle: { fontFamily: font.bodySemi, fontSize: 12 },
        tabBarIconStyle: { display: 'none' },
        tabBarLabelPosition: 'below-icon',
        tabBarItemStyle: { justifyContent: 'center' },
        tabBarIcon: () => null,
      }}>
      <Tab.Screen name="Skuad" component={SquadScreen} />
      <Tab.Screen name="Pemain" component={PlayersScreen} />
      <Tab.Screen name="Poin" component={PointsScreen} />
      <Tab.Screen name="Liga" component={LeagueScreen} />
      <Tab.Screen name="Aturan" component={RulesScreen} />
    </Tab.Navigator>
  );
}

function Gate() {
  const t = useTheme();
  const { session, loading } = useAuth();
  const nav = { ...(t.dark ? DarkTheme : DefaultTheme), colors: { ...(t.dark ? DarkTheme : DefaultTheme).colors, background: t.bg, card: t.surface, border: t.line, primary: t.accent, text: t.ink } };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar barStyle={t.dark ? 'light-content' : 'dark-content'} />
      {loading ? <Loading /> : session ? <NavigationContainer theme={nav}><Tabs /></NavigationContainer> : <AuthScreen />}
      <ToastHost />
    </View>
  );
}

export default function AppRoot() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={qc}>
        <AuthProvider><Gate /></AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
