import { useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Button, Card, Label } from '@/components/ui';
import { Spacing, useTheme } from '@/constants/theme';
import { Alert } from '@/lib/alert';
import {
  backupNow,
  connect,
  disconnect,
  getCloudStatus,
  restoreFromCloud,
  subscribeCloud,
} from '@/lib/cloud-backup';
import { LOCALE } from '@/lib/dates';

function when(ts?: number | string) {
  if (!ts) return '';
  return new Date(ts).toLocaleString(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Settings card: automatic backup to a private GitHub repo (web only). */
export function CloudBackupCard() {
  const c = useTheme();
  const status = useSyncExternalStore(subscribeCloud, getCloudStatus, getCloudStatus);
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onConnect = async () => {
    setBusy(true);
    setError(null);
    const res = await connect(repo, token);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setToken('');
    if (res.existingBackup !== null) {
      Alert.alert(
        'נמצא גיבוי ב-GitHub',
        `${res.existingBackup ? `מ־${when(res.existingBackup)}. ` : ''}לשחזר אותו לטלפון? זה יחליף את מה שיש באפליקציה עכשיו.`,
        [
          { text: 'לא עכשיו', style: 'cancel', onPress: () => backupNow() },
          { text: 'שחזור', onPress: () => restore() },
        ],
      );
    } else {
      backupNow(true);
    }
  };

  const restore = async () => {
    const r = await restoreFromCloud();
    if (r === 'none') Alert.alert('אין עדיין גיבוי במאגר.');
    else if (r === 'invalid') Alert.alert('הקובץ במאגר לא נראה כמו גיבוי של האפליקציה.');
    else if (typeof r === 'object') Alert.alert('השחזור נכשל', r.error);
  };

  const confirmRestore = () =>
    Alert.alert('לשחזר מ-GitHub?', 'כל מה שיש באפליקציה עכשיו יוחלף בגיבוי האחרון מהמאגר.', [
      { text: 'ביטול', style: 'cancel' },
      { text: 'שחזור', style: 'destructive', onPress: restore },
    ]);

  const confirmDisconnect = () =>
    Alert.alert('לנתק את הגיבוי האוטומטי?', 'הגיבויים שכבר במאגר נשארים שם.', [
      { text: 'ביטול', style: 'cancel' },
      { text: 'ניתוק', style: 'destructive', onPress: () => disconnect() },
    ]);

  const ltrField = [styles.field, { backgroundColor: c.background, borderColor: c.border, color: c.text }];

  if (status.state === 'off') {
    return (
      <Card>
        <Label>גיבוי אוטומטי ל-GitHub</Label>
        <Text style={[styles.hint, { color: c.textSecondary }]}>
          היומן יישמר לבד לקובץ במאגר פרטי שלך ב-GitHub, כמה שניות אחרי כל שינוי. כל שמירה נשמרת בהיסטוריה של
          המאגר.
        </Text>
        <Text style={[styles.steps, { color: c.textSecondary }]}>
          {'1. ב-GitHub: מאגר חדש, פרטי (Private), למשל WhatsInMyHead-backup.\n' +
            '2. Settings ← Developer settings ← Fine-grained tokens ← Generate new token: גישה רק למאגר הזה, והרשאת Contents: Read and write.\n' +
            '3. להעתיק לכאן את שם המאגר ואת הטוקן.'}
        </Text>
        <TextInput
          value={repo}
          onChangeText={setRepo}
          placeholder="user/WhatsInMyHead-backup"
          placeholderTextColor={c.textFaint}
          autoCapitalize="none"
          autoCorrect={false}
          style={ltrField}
          accessibilityLabel="שם המאגר"
        />
        <TextInput
          value={token}
          onChangeText={setToken}
          placeholder="github_pat_…"
          placeholderTextColor={c.textFaint}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          style={ltrField}
          accessibilityLabel="טוקן"
        />
        {error && <Text style={[styles.hint, { color: c.danger }]}>{error}</Text>}
        <Button
          title={busy ? 'בודק…' : 'חיבור'}
          onPress={onConnect}
          disabled={busy || !repo.trim() || !token.trim()}
        />
      </Card>
    );
  }

  return (
    <Card>
      <Label>גיבוי אוטומטי ל-GitHub</Label>
      <Text style={[styles.status, { color: c.text }]}>✓ מגבה ל־{status.repo}</Text>
      <Text style={[styles.hint, { color: status.state === 'error' ? c.danger : c.textSecondary }]}>
        {status.state === 'saving'
          ? 'שומר…'
          : status.state === 'error'
            ? `⚠︎ ${status.message}`
            : status.lastSuccess
              ? `גיבוי אחרון: ${when(status.lastSuccess)}`
              : 'עוד לא גובה.'}
      </Text>
      <Button title="גיבוי עכשיו" variant="secondary" onPress={() => backupNow(true)} />
      <View style={styles.row}>
        <Button title="שחזור מ-GitHub" variant="ghost" onPress={confirmRestore} style={{ flex: 1 }} />
        <Button title="ניתוק" variant="ghost" onPress={confirmDisconnect} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, lineHeight: 19 },
  steps: { fontSize: 13, lineHeight: 20 },
  status: { fontSize: 16, fontWeight: '600' },
  // Repo names and tokens are English: type them left-to-right.
  field: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  row: { flexDirection: 'row', gap: Spacing.sm },
});
