import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { Button, Card, Label } from '@/components/ui';
import { Fonts, Spacing, useTheme } from '@/constants/theme';
import { formatTime, todayKey } from '@/lib/dates';
import { CloudBackupCard } from '@/components/cloud-backup';
import { Alert } from '@/lib/alert';
import { cloudBackupSupported } from '@/lib/cloud-backup';
import { backupSupported, makeBackup, pickAndRestoreBackup } from '@/lib/backup';
import { useDb } from '@/lib/db-provider';
import { buildCsv } from '@/lib/export';
import { ensureNotificationPermission } from '@/lib/reminders';
import { saveFile } from '@/lib/save-file';
import { useSettings } from '@/lib/settings';

const isWeb = Platform.OS === 'web';

export default function SettingsScreen() {
  const c = useTheme();
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { settings, update } = useSettings();
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  const toggleReminder = async (on: boolean) => {
    if (on && !(await ensureNotificationPermission())) {
      Alert.alert('ההתראות כבויות', 'כדי לקבל תזכורות, תאפשר התראות בהגדרות של האייפון.');
      return;
    }
    await update({ reminderEnabled: on, reminderAsked: true });
  };

  const timeValue = new Date();
  timeValue.setHours(settings.reminderHour, settings.reminderMinute, 0, 0);

  const exportAll = async () => {
    const csv = await buildCsv(db);
    await saveFile(`WhatsInMyHead-${todayKey()}.csv`, csv, 'text/csv', 'public.comma-separated-values-text');
  };

  const backup = async () => {
    await saveFile(`WhatsInMyHead-backup-${todayKey()}.json`, await makeBackup(db), 'application/json');
  };

  const restore = () => {
    Alert.alert('לשחזר מגיבוי?', 'כל מה שיש עכשיו באפליקציה יוחלף בתוכן של קובץ הגיבוי.', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'שחזור',
        style: 'destructive',
        onPress: async () => {
          const result = await pickAndRestoreBackup();
          if (result === 'invalid') Alert.alert('הקובץ הזה לא נראה כמו גיבוי של האפליקציה.');
        },
      },
    ]);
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
          <Text style={[styles.rowText, { color: c.link }]}>‹</Text>
        </Card>
      </Pressable>

      {!isWeb && (
        <>
          <Label style={styles.section}>תזכורת ערב</Label>
          <Card>
            <View style={styles.row}>
              <Text style={[styles.rowText, { color: c.text }]}>תזכיר לי לסכם את היום</Text>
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
                      <Text style={[styles.rowText, { color: c.link }]}>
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
            <Text style={[styles.hint, { color: c.textSecondary }]}>לא תגיע בימים שכבר כתבת בהם.</Text>
          </Card>
        </>
      )}

      <Label style={styles.section}>המידע שלי</Label>
      <Card>
        <Text style={[styles.hint, { color: c.textSecondary, fontSize: 14, lineHeight: 20 }]}>
          {isWeb
            ? 'הכול נשמר רק בטלפון הזה. שים לב: מחיקת האייקון ממסך הבית או ניקוי נתוני ספארי מוחקים את הנתונים, אז כדאי להפעיל גיבוי אוטומטי למטה.'
            : 'הכול נשמר רק בטלפון הזה, בלי חשבון ובלי ענן, ונכלל בגיבוי הרגיל של האייפון.'}
        </Text>
        <Button title="ייצוא לטבלה (אקסל)" variant="secondary" onPress={exportAll} />
        <Text style={[styles.hint, { color: c.textSecondary }]}>
          שורה לכל יום, עמודה לכל מעקב, והכתיבה שלך. נפתח באקסל, Numbers או Google Sheets.
        </Text>
      </Card>

      {backupSupported && (
        <>
          <Label style={styles.section}>גיבוי</Label>
          {cloudBackupSupported && <CloudBackupCard />}
          <Card>
            <Button title="שמירת קובץ גיבוי" variant="secondary" onPress={backup} />
            <Text style={[styles.hint, { color: c.textSecondary }]}>
              קובץ אחד עם הכול, כולל התמונות. כדאי לשמור אותו ב־Files או ב־iCloud Drive.
            </Text>
            <Button title="שחזור מגיבוי" variant="ghost" onPress={restore} />
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  title: { fontSize: 36, fontFamily: Fonts.title, marginBottom: Spacing.md },
  section: { marginTop: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  rowText: { fontSize: 16 },
  hint: { fontSize: 13, lineHeight: 18 },
});
