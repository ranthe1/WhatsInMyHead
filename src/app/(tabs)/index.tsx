import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Label, MoodPicker } from '@/components/ui';
import { Fonts, Spacing, moodInfo, useTheme, type Mood } from '@/constants/theme';
import { Themes, promptForDate, type Prompt } from '@/data/prompts';
import { addDays, formatLong, formatTime, greeting, todayKey } from '@/lib/dates';
import { getEntry, getWrittenDates, hasContent, saveEntry, setSetting, type Entry } from '@/lib/db';
import { photoUri } from '@/lib/photos';
import { ensureNotificationPermission, shuffleCount } from '@/lib/reminders';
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
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [shuffle, setShuffle] = useState(0);
  const [streak, setStreak] = useState(0);
  const [monthCount, setMonthCount] = useState(0);
  const [memory, setMemory] = useState<{ label: string; entry: Entry } | null>(null);

  const load = useCallback(async () => {
    const key = todayKey();
    setToday(key);
    const e = await getEntry(db, key);
    const written = await getWrittenDates(db);
    const s = await shuffleCount(db, key);
    setEntry(e);
    setShuffle(s);
    setPrompt(promptForDate(key, settings.themes, s));
    setStreak(streakFrom(written, key));
    setMonthCount(written.filter((d) => d.startsWith(key.slice(0, 7))).length);

    // "On this day": a year ago, else a month ago, else a week ago.
    const yearAgo = `${Number(key.slice(0, 4)) - 1}${key.slice(4)}`;
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    const monthAgo = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const candidates: [string, string][] = [
      ['One year ago today', yearAgo],
      ['One month ago', monthAgo],
      ['One week ago', addDays(key, -7)],
    ];
    setMemory(null);
    for (const [label, date] of candidates) {
      const past = await getEntry(db, date);
      if (past && hasContent(past)) {
        setMemory({ label, entry: past });
        break;
      }
    }
  }, [db, settings.themes]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const anotherPrompt = async () => {
    const next = shuffle + 1;
    setShuffle(next);
    setPrompt(promptForDate(today, settings.themes, next));
    await setSetting(db, `shuffle:${today}`, next);
    refreshReminders(); // keep tonight's notification in sync
  };

  const setMood = async (mood: Mood | null) => {
    const base = entry ?? {
      date: today,
      body: '',
      mood: null,
      prompt: null,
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
        'To get reminders, allow notifications for this app in iOS Settings, then try again.',
      );
      await update({ reminderAsked: true });
      return;
    }
    await update({ reminderEnabled: true, reminderAsked: true });
  };

  const hasWriting = !!entry && entry.body.trim().length > 0;
  const themeName = Themes.find((t) => t.id === prompt?.theme)?.name;
  const mood = moodInfo(entry?.mood);

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + Spacing.lg, paddingBottom: insets.bottom + 100 },
      ]}>
      <View style={{ gap: 2 }}>
        <Text style={[styles.greeting, { color: c.text }]}>{greeting()}</Text>
        <Text style={[styles.date, { color: c.textSecondary }]}>{formatLong(today)}</Text>
        {(streak > 1 || monthCount > 0) && (
          <Text style={[styles.stat, { color: c.accent }]}>
            {streak > 1
              ? `${streak} days in a row`
              : `${monthCount} ${monthCount === 1 ? 'day' : 'days'} written this month`}
          </Text>
        )}
      </View>

      {/* Today's prompt */}
      {prompt && (
        <Card style={{ gap: Spacing.md, paddingVertical: Spacing.lg }}>
          <Label>Today’s prompt{themeName ? ` · ${themeName}` : ''}</Label>
          <Text style={[styles.prompt, { color: c.text }]}>{prompt.text}</Text>
          <View style={styles.row}>
            <Button
              title={hasWriting ? 'Keep writing' : 'Write about this'}
              style={{ flex: 1 }}
              onPress={() =>
                router.push({ pathname: '/entry/[date]', params: { date: today, prompt: prompt.text } })
              }
            />
            <Button title="Another" variant="secondary" onPress={anotherPrompt} />
          </View>
          <Pressable
            onPress={() => router.push({ pathname: '/entry/[date]', params: { date: today } })}
            hitSlop={8}>
            <Text style={[styles.link, { color: c.textSecondary }]}>…or just write freely</Text>
          </Pressable>
        </Card>
      )}

      {/* Quick mood */}
      <Card>
        <Label>{mood ? `Today feels ${mood.label.toLowerCase()}` : 'How’s today, in one tap?'}</Label>
        <MoodPicker value={entry?.mood ?? null} onChange={setMood} />
      </Card>

      {/* Today's entry preview */}
      {entry && entry.body.trim().length > 0 && (
        <Pressable onPress={() => router.push({ pathname: '/entry/[date]', params: { date: today } })}>
          <Card>
            <Label>Today’s page{entry.place ? ` · ${entry.place}` : ''}</Label>
            <Text numberOfLines={4} style={[styles.preview, { color: c.text }]}>
              {entry.body.trim()}
            </Text>
            {entry.photos.length > 0 && (
              <View style={styles.row}>
                {entry.photos.slice(0, 4).map((p) => (
                  <Image key={p} source={{ uri: photoUri(p) }} style={styles.thumb} contentFit="cover" />
                ))}
              </View>
            )}
          </Card>
        </Pressable>
      )}

      {/* Reminder onboarding */}
      {!settings.reminderEnabled && !settings.reminderAsked && (
        <Card style={{ backgroundColor: c.accentSoft, borderColor: c.accentSoft }}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Want a gentle nudge?</Text>
          <Text style={[styles.body, { color: c.textSecondary }]}>
            One notification each evening with that day’s prompt — and none on days you’ve already written.
          </Text>
          <View style={styles.row}>
            <Button
              title={`Remind me at ${formatTime(settings.reminderHour, settings.reminderMinute)}`}
              style={{ flex: 1 }}
              onPress={enableReminder}
            />
            <Button title="Not now" variant="ghost" onPress={() => update({ reminderAsked: true })} />
          </View>
          <Text style={[styles.hint, { color: c.textSecondary }]}>You can change the time in Settings.</Text>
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
            {memory.entry.body.trim() ? (
              <Text numberOfLines={5} style={[styles.preview, { color: c.text }]}>
                {memory.entry.body.trim()}
              </Text>
            ) : (
              <Text style={[styles.preview, { color: c.textSecondary }]}>
                You felt {moodInfo(memory.entry.mood)?.label.toLowerCase() ?? 'something'} that day.
              </Text>
            )}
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
  prompt: { fontSize: 24, lineHeight: 32, fontFamily: Fonts.serif },
  row: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  link: { fontSize: 15, textAlign: 'center' },
  preview: { fontSize: 17, lineHeight: 25, fontFamily: Fonts.serif },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
  hint: { fontSize: 13 },
});
