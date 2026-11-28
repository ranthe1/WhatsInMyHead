import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { isValidKey } from '@/lib/dates';
import { DB_NAME, migrate } from '@/lib/db';
import { SettingsProvider } from '@/lib/settings';

// Show reminders as banners even if the app happens to be open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Tapping a reminder opens that day's page. (Native only.) */
function NotificationOpener() {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!response) return;
    const id = response.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    const date = response.notification.request.content.data?.date;
    if (isValidKey(date)) router.push({ pathname: '/entry/[date]', params: { date } });
  }, [response]);
  return null;
}

function AppStack() {
  const scheme = useColorScheme();
  const c = Colors[scheme === 'dark' ? 'dark' : 'light'];
  return (
    <>
      {Platform.OS !== 'web' && <NotificationOpener />}
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: c.background },
          headerTintColor: c.accent,
          headerTitleStyle: { color: c.text },
          contentStyle: { backgroundColor: c.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="entry/[date]" options={{ title: '', headerBackTitle: 'Back' }} />
        <Stack.Screen name="trackers" options={{ title: 'Trackers', headerBackTitle: 'Back' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const c = Colors[scheme === 'dark' ? 'dark' : 'light'];
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, background: c.background, primary: c.accent, card: c.background },
      }}>
      <SQLiteProvider databaseName={DB_NAME} onInit={migrate}>
        <SettingsProvider>
          <AppStack />
        </SettingsProvider>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
