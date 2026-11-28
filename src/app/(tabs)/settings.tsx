import DateTimePicker from '@react-native-community/datetimepicker';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Label } from '@/components/ui';
import { Fonts, Spacing, useTheme } from '@/constants/theme';
import { formatTime, todayKey } from '@/lib/dates';
import { getAllEntries, getAllLogs, getTrackers } from '@/lib/db';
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
      Alert.alert('Notifications are off', 'Allow notifications for Kuntz in iOS Settings to get reminders.');
      return;
    }
    await update({ reminderEnabled: on, reminderAsked: true });
  };

  const timeValue = new Date();
  timeValue.setHours(settings.reminderHour, settings.reminderMinute, 0, 0);

  const exportAll = async () => {
    const data = {
      exportedAt: new Date().toISOString(),
      trackers: await getTrackers(db, true),
      trackerLogs: await getAllLogs(db),
      entries: await getAllEntries(db),
    };
    const file = new File(Paths.cache, `kuntz-export-${todayKey()}.json`);
    if (file.exists) file.delete();
    file.create();
    file.write(JSON.stringify(data, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export Kuntz data' });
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

      <Label>What you track</Label>
      <Pressable onPress={() => router.push('/trackers')}>
        <Card style={[styles.row, { flexDirection: 'row' }]}>
          <Text style={[styles.rowText, { color: c.text }]}>Edit trackers</Text>
          <Text style={[styles.rowText, { color: c.accent }]}>›</Text>
        </Card>
      </Pressable>

      <Label style={styles.section}>Evening reminder</Label>
      <Card>
        <View style={styles.row}>
          <Text style={[styles.rowText, { color: c.text }]}>Remind me to check in</Text>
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
        <Text style={[styles.hint, { color: c.textSecondary }]}>Skipped on days you’ve already written.</Text>
      </Card>

      <Label style={styles.section}>Your data</Label>
      <Card>
        <Text style={[styles.hint, { color: c.textSecondary, fontSize: 14, lineHeight: 20 }]}>
          Everything lives only on this phone — no account, no cloud. It’s included in your regular iPhone
          backup. Export a copy of your trackers and writing anytime (photos stay on the phone).
        </Text>
        <Button title="Export as JSON" variant="secondary" onPress={exportAll} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  title: { fontSize: 32, fontFamily: Fonts.serif, fontWeight: '600', marginBottom: Spacing.md },
  section: { marginTop: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  rowText: { fontSize: 16 },
  hint: { fontSize: 13, lineHeight: 18 },
});
