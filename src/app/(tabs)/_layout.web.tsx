import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';

import { Fonts, useTheme } from '@/constants/theme';

/** Web: a regular bottom tab bar (the native tabs render as top pills on the web). */
export default function TabsLayout() {
  const c = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.barActive,
        tabBarInactiveTintColor: c.barInactive,
        tabBarStyle: {
          backgroundColor: c.bar,
          borderTopColor: c.bar,
          // Room for icon + Hebrew label, plus the iPhone home-indicator area when installed.
          height: 'calc(62px + env(safe-area-inset-bottom))' as unknown as number,
          paddingBottom: 'env(safe-area-inset-bottom)' as unknown as number,
        },
        tabBarItemStyle: { paddingVertical: 2 },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 16, fontFamily: Fonts.bodyBold, flexShrink: 0 },
        sceneStyle: { backgroundColor: c.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'היום',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? 'sunny' : 'sunny-outline'} color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'יומן',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? 'book' : 'book-outline'} color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'הגדרות',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? 'settings' : 'settings-outline'} color={color as string} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
