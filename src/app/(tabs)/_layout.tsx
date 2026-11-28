import { NativeTabs } from 'expo-router/native-tabs';

import { Fonts, useTheme } from '@/constants/theme';

export default function TabsLayout() {
  const c = useTheme();
  return (
    <NativeTabs tintColor={c.barActive} backgroundColor={c.bar} labelStyle={{ fontFamily: Fonts.bodyBold }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>היום</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="wb_sunny" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="journal">
        <NativeTabs.Trigger.Label>יומן</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>הגדרות</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
