import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { DarkTheme, Stack, ThemeProvider, router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { DevSettings, I18nManager, Platform, Pressable, useColorScheme } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';
import { isValidKey } from '@/lib/dates';
import { DbProvider } from '@/lib/db-provider';
import { SettingsProvider } from '@/lib/settings';

// The whole app is Hebrew, so lay everything out right-to-left.
// Real builds get this from the expo-localization plugin (forcesRTL) in app.json.
// Expo Go ignores that native setting, so force it at runtime and reload once.
if (Platform.OS === 'web') {
  if (typeof document !== 'undefined') {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';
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
          headerTintColor: c.link,
          headerTitleStyle: { color: c.text, fontFamily: Fonts.title },
          contentStyle: { backgroundColor: c.background },
          // Web: the stock back arrow doesn't know the page is RTL, so draw our own pointing right.
          ...(Platform.OS === 'web' && {
            headerLeft: () => (
              <Pressable
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                accessibilityRole="button"
                accessibilityLabel="חזרה"
                hitSlop={10}
                style={{ paddingHorizontal: 8 }}>
                <Ionicons name="arrow-forward" size={24} color={c.link} />
              </Pressable>
            ),
          }),
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="entry/[date]" options={{ title: '', headerBackTitle: 'חזרה' }} />
        <Stack.Screen name="trackers" options={{ title: 'מעקבים', headerBackTitle: 'חזרה' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [Fonts.title]: require('@/assets/fonts/DrugulinCLM-Bold.ttf'),
    [Fonts.body]: require('@/assets/fonts/MiriamLibre_400Regular.ttf'),
    [Fonts.bodyBold]: require('@/assets/fonts/MiriamLibre_700Bold.ttf'),
  });
  const scheme = useColorScheme();
  // Wait for the fonts (a few ms; cached offline on the web) so text never jumps.
  if (!fontsLoaded && !fontError) return null;
  const base = DarkTheme; // the app is always dark
  const c = Colors[scheme === 'dark' ? 'dark' : 'light'];
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, background: c.background, primary: c.accent, card: c.background },
      }}>
      <DbProvider>
        <SettingsProvider>
          <AppStack />
        </SettingsProvider>
      </DbProvider>
    </ThemeProvider>
  );
}
