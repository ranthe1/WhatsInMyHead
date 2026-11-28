import DateTimePicker from '@react-native-community/datetimepicker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Label } from '@/components/ui';
import { Fonts, Spacing, useTheme } from '@/constants/theme';
import { Prompts, Themes, type ThemeId } from '@/data/prompts';
import { formatTime, todayKey } from '@/lib/dates';
import { getAllEntries } from '@/lib/db';
import { ensureNotificationPermission } from '@/lib/reminders';
import { useSettings } from '@/lib/settings';

export default function SettingsScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { settings, update } = useSettings();
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  const toggleReminder = async (on: boolean) => {
    if (on && !(await ensureNotificationPermission())) {
      Alert.alert(
        'Notifications are off',
        'Allow notifications for this app in iOS Settings to get reminders.',
      );
      return;
    }
    await update({ reminderEnabled: on, reminderAsked: true });
  };

  const timeValue = new Date();
  timeValue.setHours(settings.reminderHour, settings.reminderMinute, 0, 0);

  const toggleTheme = (id: ThemeId, on: boolean) => {
    const next = on ? [...settings.themes, id] : settings.themes.filter((t) => t !== id);
    if (next.length === 0) return; // keep at least one
    update({ themes: next });
  };

  const exportAll = async () => {
    const entries = await getAllEntries(db);
    const file = new File(Paths.cache, `daybook-export-${todayKey()}.json`);
    if (file.exists) file.delete();
    file.create();
    file.write(JSON.stringify({ exportedAt: new Date().toISOString(), entries }, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export journal' });
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + Spacing.lg, paddingBottom: insets.bottom + 100 },
      ]}>
      <Text style={[styles.title, { color: c.text }]}>Settings</Text>

      <Label>Daily reminder</Label>
      <Card>
        <View style={styles.row}>
          <Text style={[styles.rowText, { color: c.text }]}>Remind me to write</Text>
          <Switch
            value={settings.reminderEnabled}
            onValueChange={toggleReminder}
            trackColor={{ true: c.accent }}
          />
        </View>
        {settings.reminderEnabled && (
          <View style={styles.row}>
            <Text style={[styles.rowText, { color: c.text }]}>Time</Text>
            {Platform.OS === 'ios' ? (
              <DateTimePicker
                mode="time"
                display="compact"
                value={timeValue}
                accentColor={c.accent}
                onValueChange={(_, d) =>
                  update({ reminderHour: d.getHours(), reminderMinute: d.getMinutes() })
                }
              />
            ) : (
              <>
                <Pressable onPress={() => setShowAndroidPicker(true)}>
                  <Text style={[styles.rowText, { color: c.accent }]}>
                    {formatTime(settings.reminderHour, settings.reminderMinute)}
                  </Text>
                </Pressable>
                {showAndroidPicker && (
                  <DateTimePicker
                    mode="time"
                    value={timeValue}
                    onValueChange={(_, d) => {
                      setShowAndroidPicker(false);
                      update({ reminderHour: d.getHours(), reminderMinute: d.getMinutes() });
                    }}
                    onDismiss={() => setShowAndroidPicker(false)}
                  />
                )}
              </>
            )}
          </View>
        )}
        <Text style={[styles.hint, { color: c.textSecondary }]}>
          Each reminder shows that day’s prompt. Days you’ve already written are skipped.
        </Text>
      </Card>

      <Label>Prompt themes</Label>
      <Card style={{ gap: 0, paddingVertical: Spacing.xs }}>
        {Themes.map((t, i) => {
          const on = settings.themes.includes(t.id);
          const count = Prompts.filter((p) => p.theme === t.id).length;
          return (
            <View
              key={t.id}
              style={[
                styles.row,
                styles.themeRow,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
              ]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowText, { color: c.text }]}>{t.name}</Text>
                <Text style={[styles.hint, { color: c.textSecondary }]}>
                  {t.description} · {count}
                </Text>
              </View>
              <Switch
                value={on}
                onValueChange={(v) => toggleTheme(t.id, v)}
                disabled={on && settings.themes.length === 1}
                trackColor={{ true: c.accent }}
              />
            </View>
          );
        })}
      </Card>

      <Label>Your data</Label>
      <Card>
        <Text style={[styles.hint, { color: c.textSecondary, fontSize: 14, lineHeight: 20 }]}>
          Your journal lives only on this phone — no account, no cloud. It’s included in your regular iPhone
          backup. Export a copy of your writing anytime (photos stay on the phone).
        </Text>
        <Button title="Export as JSON" variant="secondary" onPress={exportAll} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  title: { fontSize: 32, fontFamily: Fonts.serif, fontWeight: '600', marginBottom: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  themeRow: { paddingVertical: Spacing.sm },
  rowText: { fontSize: 16 },
  hint: { fontSize: 13, lineHeight: 18 },
});
