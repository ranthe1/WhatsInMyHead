import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '@/lib/db-provider';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/text';
import { Card, Label } from '@/components/ui';
import { Fonts, Moods, Spacing, moodLabel, useTheme } from '@/constants/theme';
import { formatShort, monthLabel, toKey, todayKey, todayDate } from '@/lib/dates';
import {
  formatAmount,
  getAllEntries,
  getAllLogs,
  getTrackers,
  type Entry,
  type LogRow,
  type Tracker,
} from '@/lib/db';
import { photoUri } from '@/lib/photos';

const WEEKDAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

type Day = { date: string; entry: Entry | null; logs: LogRow[] };

export default function JournalScreen() {
  const c = useTheme();
  const db = useDb();
  const insets = useSafeAreaInsets();
  const now = todayDate(); // the app's day (switches at the chosen hour, not midnight)
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [entries, setEntries] = useState<Entry[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [query, setQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setEntries(await getAllEntries(db));
        setLogs(await getAllLogs(db));
        setTrackers(await getTrackers(db, true));
      })();
    }, [db]),
  );

  const trackerById = useMemo(() => new Map(trackers.map((t) => [t.id, t])), [trackers]);
  const days = useMemo(() => {
    const map = new Map<string, Day>();
    const get = (date: string) => {
      let d = map.get(date);
      if (!d) map.set(date, (d = { date, entry: null, logs: [] }));
      return d;
    };
    entries.forEach((e) => (get(e.date).entry = e));
    logs.forEach((l) => trackerById.has(l.tracker_id) && get(l.date).logs.push(l));
    return map;
  }, [entries, logs, trackerById]);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const today = todayKey();
  const q = query.trim().toLowerCase();
  const list: Day[] = q
    ? entries
        .filter((e) => `${e.body} ${e.place ?? ''}`.toLowerCase().includes(q))
        .map((e) => days.get(e.date)!)
    : [...days.values()]
        .filter((d) => d.date.startsWith(monthPrefix))
        .sort((a, b) => b.date.localeCompare(a.date));

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysSoFar = isCurrentMonth ? now.getDate() : daysInMonth;

  // calendar cells
  const firstWeekday = new Date(year, month, 1).getDay();
  const cells: (string | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toKey(new Date(year, month, i + 1))),
  ];
  while (cells.length % 7) cells.push(null);

  // month stats per active tracker
  const monthLogs = logs.filter((l) => l.date.startsWith(monthPrefix));
  const stats = trackers
    .filter((t) => !t.archived || monthLogs.some((l) => l.tracker_id === t.id))
    .map((t) => {
      const mine = monthLogs.filter((l) => l.tracker_id === t.id);
      const total = mine.reduce((s, l) => s + l.value, 0);
      return { t, count: mine.length, total };
    });

  // How often each mood showed up this month, most frequent first.
  const moodCounts = Moods.map((m) => ({
    id: m.id,
    n: entries.filter((e) => e.date.startsWith(monthPrefix) && e.moods.includes(m.id)).length,
  }))
    .filter((m) => m.n > 0)
    .sort((a, b) => b.n - a.n);

  const header = (
    <View style={{ gap: Spacing.md, marginBottom: Spacing.md }}>
      <Text style={[styles.title, { color: c.text }]}>יומן</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="חיפוש"
        placeholderTextColor={c.textFaint}
        clearButtonMode="while-editing"
        style={[styles.search, { backgroundColor: c.card, borderColor: c.border, color: c.text }]}
      />

      {!q && (
        <>
          <Card>
            <View style={styles.monthHeader}>
              <Pressable onPress={() => shiftMonth(-1)} hitSlop={12} accessibilityLabel="החודש הקודם">
                <Text style={[styles.arrow, { color: c.link }]}>›</Text>
              </Pressable>
              <Text style={[styles.monthLabel, { color: c.text }]}>{monthLabel(year, month)}</Text>
              <Pressable
                onPress={() => shiftMonth(1)}
                hitSlop={12}
                disabled={isCurrentMonth}
                accessibilityLabel="החודש הבא">
                <Text style={[styles.arrow, { color: isCurrentMonth ? c.border : c.link }]}>‹</Text>
              </Pressable>
            </View>
            <View style={styles.grid}>
              {WEEKDAYS.map((w, i) => (
                <Text key={`w${i}`} style={[styles.weekday, { color: c.textFaint }]}>
                  {w}
                </Text>
              ))}
              {cells.map((key, i) => {
                if (!key) return <View key={`e${i}`} style={styles.cell} />;
                const d = days.get(key);
                const firstMood = d?.entry?.moods[0];
                const future = key > today;
                const bg = d?.entry ? c.accentSoft : 'transparent';
                return (
                  <Pressable
                    key={key}
                    disabled={future}
                    onPress={() => router.push({ pathname: '/entry/[date]', params: { date: key } })}
                    style={styles.cell}>
                    <View
                      style={[
                        styles.dayDot,
                        { backgroundColor: bg },
                        key === today && { borderWidth: 2, borderColor: c.accent },
                      ]}>
                      <Text
                        style={[
                          styles.dayNum,
                          firstMood && styles.dayNumSmall,
                          { color: future ? c.border : d?.entry ? c.text : c.textSecondary },
                        ]}>
                        {Number(key.slice(8))}
                      </Text>
                      {firstMood ? (
                        <Text style={styles.dayEmoji}>{firstMood}</Text>
                      ) : (
                        !!d?.logs.length && <View style={[styles.logDot, { backgroundColor: c.secondary }]} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {moodCounts.length > 0 && (
            <Card>
              <Label>מצב רוח החודש</Label>
              <View style={styles.moodCounts}>
                {moodCounts.map((m) => (
                  <View
                    key={m.id}
                    style={[styles.moodCount, { backgroundColor: c.secondarySoft }]}
                    accessibilityLabel={`${moodLabel(m.id)}: ${m.n}`}>
                    <Text style={styles.moodCountEmoji}>{m.id}</Text>
                    <Text style={[styles.moodCountN, { color: c.text }]}>×{m.n}</Text>
                  </View>
                ))}
              </View>
            </Card>
          )}

          {stats.length > 0 && (
            <Card>
              <Label>החודש</Label>
              {stats.map(({ t, count, total }) => (
                <View key={t.id} style={styles.statRow}>
                  <Text style={[styles.statName, { color: c.text }]} numberOfLines={1}>
                    {t.icon ? `${t.icon}  ` : ''}
                    {t.name}
                  </Text>
                  <View style={styles.statRight}>
                    <Text style={[styles.statValue, { color: c.text }]}>
                      {t.kind === 'check' ? `${count} מתוך ${daysSoFar} ימים` : formatAmount(total, t.unit)}
                    </Text>
                    {t.kind === 'check' ? (
                      <View style={[styles.bar, { backgroundColor: c.background }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              backgroundColor: c.accent,
                              width: `${Math.min(100, (count / daysSoFar) * 100)}%`,
                            },
                          ]}
                        />
                      </View>
                    ) : (
                      <Text style={[styles.statSub, { color: c.textSecondary }]}>
                        {count === 1 ? 'ביום אחד' : `ב־${count} ימים`}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </Card>
          )}
        </>
      )}

      <Label>
        {q
          ? `${list.length === 1 ? 'תוצאה אחת' : `${list.length} תוצאות`}`
          : `תיעוד החודש: ${list.length === 1 ? 'יום אחד' : `${list.length} ימים`}`}
      </Label>
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        padding: Spacing.md,
        paddingTop: insets.top + Spacing.lg,
        paddingBottom: insets.bottom + 100,
      }}
      data={list}
      keyExtractor={(d) => d.date}
      ListHeaderComponent={header}
      keyboardDismissMode="on-drag"
      ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
      ListEmptyComponent={
        <Text style={[styles.empty, { color: c.text }]}>
          {q ? 'לא נמצא כלום.' : 'עוד אין תיעוד החודש. תלחץ על יום בלוח כדי למלא אותו.'}
        </Text>
      }
      renderItem={({ item }) => <DayRow day={item} trackerById={trackerById} />}
    />
  );
}

function DayRow({ day, trackerById }: { day: Day; trackerById: Map<number, Tracker> }) {
  const c = useTheme();
  const e = day.entry;
  const moods = e?.moods ?? [];
  const body = e?.body.trim() ?? '';
  return (
    <Pressable onPress={() => router.push({ pathname: '/entry/[date]', params: { date: day.date } })}>
      <Card style={{ flexDirection: 'row', gap: Spacing.md }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.rowDate, { color: c.text }]}>
            {formatShort(day.date)}
            {moods.length ? `  ${moods.join('')}` : ''}
            {e?.place ? (
              <Text style={[styles.rowMeta, { color: c.textSecondary }]}>{`  ·  ${e.place}`}</Text>
            ) : null}
          </Text>
          {day.logs.length > 0 && (
            <View style={styles.chips}>
              {day.logs.map((l) => {
                const t = trackerById.get(l.tracker_id)!;
                return (
                  <View key={l.tracker_id} style={[styles.chip, { backgroundColor: c.secondarySoft }]}>
                    <Text style={[styles.chipText, { color: c.text }]}>
                      {t.icon || '✓'} {t.kind === 'check' ? t.name : formatAmount(l.value, t.unit)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
          {body ? (
            <Text numberOfLines={3} style={[styles.rowBody, { color: c.text }]}>
              {body}
            </Text>
          ) : null}
        </View>
        {e?.photos[0] && (
          <Image source={{ uri: photoUri(e.photos[0]) }} style={styles.rowThumb} contentFit="cover" />
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 36, fontFamily: Fonts.title },
  search: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  monthLabel: { fontSize: 17, fontWeight: '600' },
  arrow: { fontSize: 28, lineHeight: 30, paddingHorizontal: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, fontWeight: '600', paddingVertical: 4 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3 },
  dayDot: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  dayNum: { fontSize: 14, fontWeight: '500' },
  dayNumSmall: { fontSize: 10, lineHeight: 12 },
  dayEmoji: { fontSize: 17, lineHeight: 20 },
  moodCounts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  moodCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  moodCountEmoji: { fontSize: 18 },
  moodCountN: { fontSize: 14, fontWeight: '600' },
  logDot: { position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2 },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 12,
  },
  statName: { fontSize: 16, flexShrink: 1 },
  statRight: { alignItems: 'flex-end', gap: 4 },
  statValue: { fontSize: 15, fontWeight: '600' },
  statSub: { fontSize: 12 },
  bar: { width: 110, height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  empty: { textAlign: 'center', fontSize: 15, marginTop: Spacing.lg, lineHeight: 22 },
  rowDate: { fontSize: 16, fontWeight: '600' },
  rowMeta: { fontSize: 14, fontWeight: '400' },
  rowBody: { fontSize: 16, lineHeight: 24 },
  rowThumb: { width: 72, height: 72, borderRadius: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  chipText: { fontSize: 13 },
});
