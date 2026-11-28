import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TrackerList } from '@/components/trackers';
import { Button, Card, Label, MoodPicker } from '@/components/ui';
import { Fonts, Spacing, moodInfo, useTheme, type Mood } from '@/constants/theme';
import { addDays, formatLong, formatTime, greeting, toKey, todayKey } from '@/lib/dates';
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
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { settings, update, refreshReminders } = useSettings();

  const [today, setToday] = useState(todayKey());
  const [entry, setEntry] = useState<Entry | null>(null);
  const [streak, setStreak] = useState(0);
  const [memory, setMemory] = useState<{ label: string; entry: Entry } | null>(null);

  const load = useCallback(async () => {
    const key = todayKey();
    setToday(key);
    setEntry(await getEntry(db, key));
    setStreak(streakFrom(await getWrittenDates(db), key));

    // "On this day": a year ago, else a month ago, else a week ago.
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    const candidates: [string, string][] = [
      ['One year ago today', `${Number(key.slice(0, 4)) - 1}${key.slice(4)}`],
      ['One month ago', toKey(monthAgo)],
      ['One week ago', addDays(key, -7)],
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
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const setMood = async (mood: Mood | null) => {
    const base = entry ?? {
      date: today,
      body: '',
      mood: null,
      place: null,
      lat: null,
      lon: null,
      photos: [],
    };
    const next = { ...base, mood };
    setEntry({ ...next, createdAt: entry?.createdAt ?? Date.now(), updatedAt: Date.now() });
    await saveEntry(db, next);
    refreshReminders();
  };

  const enableReminder = async () => {
    const ok = await ensureNotificationPermission();
    if (!ok) {
      Alert.alert(
        'Notifications are off',
        'To get reminders, allow notifications for Kuntz in iOS Settings.',
      );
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
        <Text style={[styles.date, { color: c.textSecondary }]}>{formatLong(today)}</Text>
        {streak > 1 && (
          <Text style={[styles.stat, { color: c.accent }]}>{streak} days journaled in a row</Text>
        )}
      </View>

      {/* Check-in */}
      <Card>
        <View style={styles.labelRow}>
          <Label>Today</Label>
          <Pressable onPress={() => router.push('/trackers')} hitSlop={8}>
            <Text style={[styles.edit, { color: c.accent }]}>Edit</Text>
          </Pressable>
        </View>
        <TrackerList date={today} />
      </Card>

      {/* Mood */}
      <Card>
        <Label>
          {entry?.mood ? `Today felt ${moodInfo(entry.mood)?.label.toLowerCase()}` : 'How did today feel?'}
        </Label>
        <MoodPicker value={entry?.mood ?? null} onChange={setMood} />
      </Card>

      {/* End-of-day journal */}
      {body ? (
        <Pressable onPress={openToday}>
          <Card>
            <Label>Tonight’s page{entry?.place ? ` · ${entry.place}` : ''}</Label>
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
            <Text style={[styles.edit, { color: c.accent }]}>Keep writing →</Text>
          </Card>
        </Pressable>
      ) : (
        <Card style={{ gap: Spacing.md }}>
          <Label>End of day</Label>
          <Text style={[styles.journalCall, { color: c.text }]}>A few lines about today?</Text>
          <Button title="Write tonight’s page" onPress={openToday} />
        </Card>
      )}

      {/* Reminder onboarding */}
      {!settings.reminderEnabled && !settings.reminderAsked && (
        <Card style={{ backgroundColor: c.secondarySoft, borderColor: c.secondarySoft }}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Want an evening nudge?</Text>
          <Text style={[styles.body, { color: c.textSecondary }]}>
            One notification a day to tick things off and write a few lines. None on days you’ve already
            written.
          </Text>
          <View style={styles.row}>
            <Button
              title={`Remind me at ${formatTime(settings.reminderHour, settings.reminderMinute)}`}
              style={{ flex: 1 }}
              onPress={enableReminder}
            />
            <Button title="Not now" variant="ghost" onPress={() => update({ reminderAsked: true })} />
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
  greeting: { fontSize: 32, fontFamily: Fonts.serif, fontWeight: '600' },
  date: { fontSize: 16 },
  stat: { fontSize: 14, fontWeight: '600', marginTop: Spacing.xs },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  edit: { fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  journalCall: { fontSize: 22, lineHeight: 30, fontFamily: Fonts.serif },
  preview: { fontSize: 17, lineHeight: 25, fontFamily: Fonts.serif },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
});
