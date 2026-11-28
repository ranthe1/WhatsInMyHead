import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '@/lib/db-provider';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { getLogs, getTrackers, setLog, type DayLogs, type Tracker } from '@/lib/db';

/** The day's check-in: one row per tracker. Saves immediately. */
export function TrackerList({ date, onChange }: { date: string; onChange?: (logs: DayLogs) => void }) {
  const db = useDb();
  const c = useTheme();
  const [trackers, setTrackers] = useState<Tracker[] | null>(null);
  const [logs, setLogs] = useState<DayLogs>({});

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const t = await getTrackers(db);
        const l = await getLogs(db, date);
        if (alive) {
          setTrackers(t);
          setLogs(l);
        }
      })();
      return () => {
        alive = false;
      };
    }, [db, date]),
  );

  const set = async (t: Tracker, value: number | null) => {
    const next = { ...logs };
    if (value == null || value <= 0) delete next[t.id];
    else next[t.id] = value;
    setLogs(next);
    await setLog(db, date, t.id, value);
    onChange?.(next);
  };

  if (!trackers) return null;
  if (trackers.length === 0) {
    return (
      <Pressable onPress={() => router.push('/trackers')} hitSlop={6}>
        <Text style={{ color: c.link, fontSize: 15 }}>+ תוסיף משהו למעקב</Text>
      </Pressable>
    );
  }

  return (
    <View>
      {trackers.map((t, i) => (
        <View
          key={t.id}
          style={[
            styles.row,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
          ]}>
          {t.kind === 'check' ? (
            <CheckRow tracker={t} done={!!logs[t.id]} onToggle={(on) => set(t, on ? 1 : null)} />
          ) : (
            <NumberRow
              key={`${t.id}:${logs[t.id] ?? 0}`}
              tracker={t}
              value={logs[t.id] ?? 0}
              onSet={(v) => set(t, v)}
            />
          )}
        </View>
      ))}
    </View>
  );
}

function Name({ tracker }: { tracker: Tracker }) {
  const c = useTheme();
  return (
    <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
      {tracker.icon ? `${tracker.icon}  ` : ''}
      {tracker.name}
    </Text>
  );
}

function CheckRow({
  tracker,
  done,
  onToggle,
}: {
  tracker: Tracker;
  done: boolean;
  onToggle: (on: boolean) => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      aria-checked={done}
      accessibilityLabel={tracker.name}
      onPress={() => {
        Haptics.impactAsync(
          done ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
        ).catch(() => {});
        onToggle(!done);
      }}
      style={styles.inner}>
      <Name tracker={tracker} />
      <View
        style={[
          styles.check,
          done ? { backgroundColor: c.accent, borderColor: c.accent } : { borderColor: c.textFaint },
        ]}>
        {done && <Text style={[styles.checkMark, { color: c.onAccent }]}>✓</Text>}
      </View>
    </Pressable>
  );
}

function NumberRow({
  tracker,
  value,
  onSet,
}: {
  tracker: Tracker;
  value: number;
  onSet: (v: number | null) => void;
}) {
  const c = useTheme();
  const [text, setText] = useState(value ? String(value) : '');
  const step = tracker.step > 0 ? tracker.step : 1;

  const bump = (dir: 1 | -1) => {
    Haptics.selectionAsync().catch(() => {});
    onSet(Math.max(0, value + dir * step) || null);
  };
  const commit = () => {
    const n = parseFloat(text.replace(',', '.'));
    onSet(isNaN(n) || n <= 0 ? null : n);
  };

  return (
    <View style={styles.inner}>
      <Name tracker={tracker} />
      <View style={styles.stepper}>
        <Pressable
          onPress={() => bump(-1)}
          disabled={!value}
          hitSlop={6}
          accessibilityLabel={`פחות ${tracker.name}`}
          style={[styles.stepBtn, { backgroundColor: c.secondarySoft, opacity: value ? 1 : 0.4 }]}>
          <Text style={[styles.stepText, { color: c.text }]}>−</Text>
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="decimal-pad"
          returnKeyType="done"
          placeholder="0"
          placeholderTextColor={c.textFaint}
          selectTextOnFocus
          accessibilityLabel={`כמות ${tracker.name}`}
          style={[styles.amount, { color: value ? c.text : c.textFaint }]}
        />
        {tracker.unit ? <Text style={[styles.unit, { color: c.textSecondary }]}>{tracker.unit}</Text> : null}
        <Pressable
          onPress={() => bump(1)}
          hitSlop={6}
          accessibilityLabel={`יותר ${tracker.name}`}
          style={[styles.stepBtn, { backgroundColor: c.accent }]}>
          <Text style={[styles.stepText, { color: c.onAccent }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 52, justifyContent: 'center' },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: Spacing.sm,
  },
  name: { fontSize: 17, flex: 1 },
  check: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { fontSize: 18, fontWeight: '700', lineHeight: 20 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, fontWeight: '600', lineHeight: 22 },
  amount: { width: 56, textAlign: 'center', fontSize: 17, fontWeight: '600', paddingVertical: 4 },
  unit: { fontSize: 14, marginRight: 2 },
});
