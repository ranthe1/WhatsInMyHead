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
      Alert.alert('ההתראות כבויות', 'כדי לקבל תזכורות, יש לאפשר התראות בהגדרות של האייפון.');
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
    const file = new File(Paths.cache, `barosh-export-${todayKey()}.json`);
    if (file.exists) file.delete();
    file.create();
    file.write(JSON.stringify(data, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'ייצוא נתונים' });
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + Spacing.lg, paddingBottom: insets.bottom + 100 },
      ]}>
      <Text style={[styles.title, { color: c.text }]}>הגדרות</Text>

      <Label>מעקב</Label>
      <Pressable onPress={() => router.push('/trackers')}>
        <Card style={[styles.row, { flexDirection: 'row' }]}>
          <Text style={[styles.rowText, { color: c.text }]}>עריכת המעקבים</Text>
          <Text style={[styles.rowText, { color: c.accent }]}>‹</Text>
        </Card>
      </Pressable>

      <Label style={styles.section}>תזכורת ערב</Label>
      <Card>
        <View style={styles.row}>
          <Text style={[styles.rowText, { color: c.text }]}>להזכיר לי לסכם את היום</Text>
          <Switch
            value={settings.reminderEnabled}
            onValueChange={toggleReminder}
            trackColor={{ true: c.accent }}
          />
        </View>
        {settings.reminderEnabled && (
          <View style={styles.row}>
            <Text style={[styles.rowText, { color: c.text }]}>שעה</Text>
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
        <Text style={[styles.hint, { color: c.textSecondary }]}>לא תגיע בימים שכבר יש בהם עמוד.</Text>
      </Card>

      <Label style={styles.section}>המידע שלי</Label>
      <Card>
        <Text style={[styles.hint, { color: c.textSecondary, fontSize: 14, lineHeight: 20 }]}>
          הכול נשמר רק בטלפון הזה, בלי חשבון ובלי ענן, ונכלל בגיבוי הרגיל של האייפון. אפשר לייצא עותק של
          המעקבים והכתיבה בכל רגע (התמונות נשארות בטלפון).
        </Text>
        <Button title="ייצוא כקובץ JSON" variant="secondary" onPress={exportAll} />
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
