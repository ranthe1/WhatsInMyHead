import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { DevSettings, I18nManager, Platform, useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { isValidKey } from '@/lib/dates';
import { DB_NAME, migrate } from '@/lib/db';
import { SettingsProvider } from '@/lib/settings';

// The whole app is Hebrew, so lay everything out right-to-left.
// Real builds get this from the expo-localization plugin (forcesRTL) in app.json.
// Expo Go ignores that native setting, so force it at runtime and reload once.
if (Platform.OS === 'web') {
  if (typeof document !== 'undefined') {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';
    // The web build of NativeTabs hard-codes dir="ltr" on its container; undo that.
    const style = document.createElement('style');
    style.textContent = '[dir="ltr"] { direction: rtl; }';
    document.head.appendChild(style);
  }
} else if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  if (__DEV__) DevSettings.reload();
}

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
        <Stack.Screen name="entry/[date]" options={{ title: '', headerBackTitle: 'חזרה' }} />
        <Stack.Screen name="trackers" options={{ title: 'מעקבים', headerBackTitle: 'חזרה' }} />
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
