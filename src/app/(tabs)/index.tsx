import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '@/lib/db-provider';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, Platform } from 'react-native';

import { Text } from '@/components/text';
import { Alert } from '@/lib/alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TrackerList } from '@/components/trackers';
import { Button, Card, Label, MoodPicker } from '@/components/ui';
import { Fonts, Spacing, moodLabel, useTheme, type Mood } from '@/constants/theme';
import {
  addDays,
  formatLong,
  formatTime,
  greeting,
  toKey,
  todayKey,
  LOCALE,
  fromKey,
  isLateNight,
  todayDate,
} from '@/lib/dates';
import { getEntry, getWrittenDates, saveEntry, type Entry } from '@/lib/db';
import { photoUri } from '@/lib/photos';
import { ensureNotificationPermission } from '@/lib/reminders';
import { useSettings } from '@/lib/settings';

function streakFrom(dates: string[], today: string): number {
  const set = new Set(dates);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export default function TodayScreen() {
  const c = useTheme();
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { settings, update, refreshReminders } = useSettings();

  const [today, setToday] = useState(todayKey());
  const [entry, setEntry] = useState<Entry | null>(null);
  const [streak, setStreak] = useState(0);
  const [memory, setMemory] = useState<{ label: string; entry: Entry } | null>(null);

  const load = useCallback(async () => {
    const key = todayKey(new Date(), settings.dayStartHour);
    const e = await getEntry(db, key);
    setToday(key);
    setEntry(e);
    setStreak(streakFrom(await getWrittenDates(db), key));

    // "On this day": a year ago, else a month ago, else a week ago.
    const monthAgo = todayDate();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    const candidates: [string, string][] = [
      ['היום לפני שנה', `${Number(key.slice(0, 4)) - 1}${key.slice(4)}`],
      ['לפני חודש', toKey(monthAgo)],
      ['לפני שבוע', addDays(key, -7)],
    ];
    let found: { label: string; entry: Entry } | null = null;
    for (const [label, date] of candidates) {
      const past = await getEntry(db, date);
      if (past && past.body.trim()) {
        found = { label, entry: past };
        break;
      }
    }
    setMemory(found);
  }, [db, settings.dayStartHour]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const setMoods = async (moods: Mood[]) => {
    const base = entry ?? {
      date: today,
      body: '',
      moods: [],
      place: null,
      lat: null,
      lon: null,
      photos: [],
    };
    const next = { ...base, moods };
    setEntry({ ...next, createdAt: entry?.createdAt ?? Date.now(), updatedAt: Date.now() });
    await saveEntry(db, next);
    refreshReminders();
  };

  const enableReminder = async () => {
    const ok = await ensureNotificationPermission();
    if (!ok) {
      Alert.alert('ההתראות כבויות', 'כדי לקבל תזכורות, תאפשר התראות בהגדרות של האייפון.');
      await update({ reminderAsked: true });
      return;
    }
    await update({ reminderEnabled: true, reminderAsked: true });
  };

  const openToday = () => router.push({ pathname: '/entry/[date]', params: { date: today } });
  const body = entry?.body.trim() ?? '';

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + Spacing.lg, paddingBottom: insets.bottom + 100 },
      ]}>
      <View style={{ gap: 2 }}>
        <Text style={[styles.greeting, { color: c.text }]}>{greeting()}</Text>
        <Text style={[styles.date, { color: c.text }]}>{formatLong(today)}</Text>
        {isLateNight() && (
          <Text style={[styles.lateNight, { color: c.textSecondary }]}>
            עדיין {fromKey(today).toLocaleDateString(LOCALE, { weekday: 'long' })} · היום מתחלף ב־
            {formatTime(settings.dayStartHour, 0)}
          </Text>
        )}
        {streak > 1 && <Text style={[styles.stat, { color: c.link }]}>כתבת {streak} ימים ברצף</Text>}
      </View>

      {/* Check-in */}
      <Card>
        <View style={styles.labelRow}>
          <Label>היום</Label>
          <Pressable onPress={() => router.push('/trackers')} hitSlop={8}>
            <Text style={[styles.edit, { color: c.link }]}>עריכה</Text>
          </Pressable>
        </View>
        <TrackerList date={today} />
      </Card>

      {/* Mood */}
      <Card>
        <Label>
          {entry?.moods.length ? `מצב רוח היום: ${entry.moods.map(moodLabel).join(', ')}` : 'מצב רוח היום'}
        </Label>
        <MoodPicker value={entry?.moods ?? []} onChange={setMoods} />
      </Card>

      {/* End-of-day journal */}
      {body ? (
        <Pressable onPress={openToday}>
          <Card>
            <Label>העמוד של הערב{entry?.place ? ` · ${entry.place}` : ''}</Label>
            <Text numberOfLines={5} style={[styles.preview, { color: c.text }]}>
              {body}
            </Text>
            {!!entry?.photos.length && (
              <View style={styles.row}>
                {entry.photos.slice(0, 4).map((p) => (
                  <Image key={p} source={{ uri: photoUri(p) }} style={styles.thumb} contentFit="cover" />
                ))}
              </View>
            )}
            <Text style={[styles.edit, { color: c.link }]}>תמשיך לכתוב ←</Text>
          </Card>
        </Pressable>
      ) : (
        <Card style={{ gap: Spacing.md }}>
          <Label>סוף היום</Label>
          <Text style={[styles.journalCall, { color: c.text }]}>צדיק, כתבת היום?</Text>
          <Button title="זמן לסכם את היום" onPress={openToday} />
        </Card>
      )}

      {/* Reminder onboarding */}
      {Platform.OS !== 'web' && !settings.reminderEnabled && !settings.reminderAsked && (
        <Card style={{ backgroundColor: c.secondarySoft, borderColor: c.secondarySoft }}>
          <Text style={[styles.cardTitle, { color: c.text }]}>תזכורת קטנה בערב?</Text>
          <Text style={[styles.body, { color: c.textSecondary }]}>
            התראה אחת בערב שתזכיר לך לסמן ולכתוב כמה שורות. בימים שכבר כתבת – היא לא תגיע.
          </Text>
          <View style={styles.row}>
            <Button
              title={`תזכיר לי ב־${formatTime(settings.reminderHour, settings.reminderMinute)}`}
              style={{ flex: 1 }}
              onPress={enableReminder}
            />
            <Button title="לא עכשיו" variant="ghost" onPress={() => update({ reminderAsked: true })} />
          </View>
        </Card>
      )}

      {/* On this day */}
      {memory && (
        <Pressable
          onPress={() => router.push({ pathname: '/entry/[date]', params: { date: memory.entry.date } })}>
          <Card>
            <Label>
              {memory.label}
              {memory.entry.place ? ` · ${memory.entry.place}` : ''}
            </Label>
            <Text numberOfLines={5} style={[styles.preview, { color: c.text }]}>
              {memory.entry.body.trim()}
            </Text>
          </Card>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: Spacing.md, gap: Spacing.md },
  greeting: { fontSize: 36, fontFamily: Fonts.title },
  date: { fontSize: 16 },
  lateNight: { fontSize: 14, marginTop: 2 },
  stat: { fontSize: 14, fontWeight: '600', marginTop: Spacing.xs },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  edit: { fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  journalCall: { fontSize: 24, lineHeight: 32, fontFamily: Fonts.title },
  preview: { fontSize: 17, lineHeight: 26 },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
});
