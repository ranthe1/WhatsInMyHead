import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, Label } from '@/components/ui';
import { Fonts, Spacing, moodInfo, useTheme } from '@/constants/theme';
import { formatShort, monthLabel, toKey, todayKey } from '@/lib/dates';
import { getAllEntries, type Entry } from '@/lib/db';
import { photoUri } from '@/lib/photos';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function JournalScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [all, setAll] = useState<Entry[]>([]);
  const [query, setQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      getAllEntries(db).then(setAll);
    }, [db]),
  );

  const byDate = useMemo(() => new Map(all.map((e) => [e.date, e])), [all]);
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const q = query.trim().toLowerCase();
  const list = q
    ? all.filter((e) => `${e.body} ${e.place ?? ''} ${e.prompt ?? ''}`.toLowerCase().includes(q))
    : all.filter((e) => e.date.startsWith(monthPrefix));

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  // calendar cells
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toKey(new Date(year, month, i + 1))),
  ];
  while (cells.length % 7) cells.push(null);
  const today = todayKey();

  const header = (
    <View style={{ gap: Spacing.md, marginBottom: Spacing.md }}>
      <Text style={[styles.title, { color: c.text }]}>Journal</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search your pages"
        placeholderTextColor={c.textFaint}
        clearButtonMode="while-editing"
        style={[styles.search, { backgroundColor: c.card, borderColor: c.border, color: c.text }]}
      />

      {!q && (
        <Card>
          <View style={styles.monthHeader}>
            <Pressable onPress={() => shiftMonth(-1)} hitSlop={12} accessibilityLabel="Previous month">
              <Text style={[styles.arrow, { color: c.accent }]}>‹</Text>
            </Pressable>
            <Text style={[styles.monthLabel, { color: c.text }]}>{monthLabel(year, month)}</Text>
            <Pressable
              onPress={() => shiftMonth(1)}
              hitSlop={12}
              disabled={isCurrentMonth}
              accessibilityLabel="Next month">
              <Text style={[styles.arrow, { color: isCurrentMonth ? c.border : c.accent }]}>›</Text>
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
              const e = byDate.get(key);
              const mood = moodInfo(e?.mood);
              const future = key > today;
              const bg = mood ? mood.color : e ? c.accentSoft : 'transparent';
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
                        { color: mood ? '#fff' : future ? c.border : e ? c.text : c.textSecondary },
                      ]}>
                      {Number(key.slice(8))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>
      )}

      <Label>
        {q
          ? `${list.length} ${list.length === 1 ? 'match' : 'matches'}`
          : `${list.length} ${list.length === 1 ? 'page' : 'pages'} this month`}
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
      keyExtractor={(e) => e.date}
      ListHeaderComponent={header}
      keyboardDismissMode="on-drag"
      ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
      ListEmptyComponent={
        <Text style={[styles.empty, { color: c.textSecondary }]}>
          {q ? 'Nothing found.' : 'No pages yet this month. Tap a day above to write about it.'}
        </Text>
      }
      renderItem={({ item }) => <EntryRow entry={item} />}
    />
  );
}

function EntryRow({ entry }: { entry: Entry }) {
  const c = useTheme();
  const mood = moodInfo(entry.mood);
  return (
    <Pressable onPress={() => router.push({ pathname: '/entry/[date]', params: { date: entry.date } })}>
      <Card style={{ flexDirection: 'row', gap: Spacing.md }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.rowDate, { color: c.text }]}>
            {mood ? `${mood.emoji}  ` : ''}
            {formatShort(entry.date)}
          </Text>
          {entry.place && <Text style={[styles.rowMeta, { color: c.textSecondary }]}>📍 {entry.place}</Text>}
          {entry.body.trim() ? (
            <Text numberOfLines={3} style={[styles.rowBody, { color: c.text }]}>
              {entry.body.trim()}
            </Text>
          ) : (
            <Text style={[styles.rowMeta, { color: c.textFaint }]}>
              {mood ? `Felt ${mood.label.toLowerCase()}` : 'Photos only'}
            </Text>
          )}
        </View>
        {entry.photos[0] && (
          <Image source={{ uri: photoUri(entry.photos[0]) }} style={styles.rowThumb} contentFit="cover" />
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontFamily: Fonts.serif, fontWeight: '600' },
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
  empty: { textAlign: 'center', fontSize: 15, marginTop: Spacing.lg, lineHeight: 22 },
  rowDate: { fontSize: 16, fontWeight: '600' },
  rowMeta: { fontSize: 14 },
  rowBody: { fontSize: 16, lineHeight: 23, fontFamily: Fonts.serif },
  rowThumb: { width: 72, height: 72, borderRadius: 10 },
});
