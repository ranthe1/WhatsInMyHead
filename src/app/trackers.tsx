import { useFocusEffect } from 'expo-router';
import { useDb } from '@/lib/db-provider';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Alert } from '@/lib/alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Label } from '@/components/ui';
import { Spacing, useTheme } from '@/constants/theme';
import {
  addTracker,
  archiveTracker,
  getTrackers,
  reorderTrackers,
  updateTracker,
  type Tracker,
  type TrackerKind,
} from '@/lib/db';

/** Add, rename, reorder and remove the things you track each day. */
export default function TrackersScreen() {
  const c = useTheme();
  const db = useDb();
  const insets = useSafeAreaInsets();
  const [trackers, setTrackers] = useState<Tracker[]>([]);

  const load = useCallback(async () => setTrackers(await getTrackers(db)), [db]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const move = async (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= trackers.length) return;
    const next = [...trackers];
    [next[index], next[j]] = [next[j], next[index]];
    setTrackers(next);
    await reorderTrackers(
      db,
      next.map((t) => t.id),
    );
  };

  const remove = (t: Tracker) => {
    Alert.alert(`להסיר את „${t.name}”?`, 'הוא ייעלם מהסימון היומי. ההיסטוריה נשמרת.', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'הסרה',
        style: 'destructive',
        onPress: async () => {
          await archiveTracker(db, t.id);
          load();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }} keyboardVerticalOffset={100}>
      <ScrollView
        style={{ backgroundColor: c.background }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 60 }]}>
        <Label>הסימון היומי שלי</Label>
        <Card style={{ gap: 0, paddingVertical: Spacing.xs }}>
          {trackers.length === 0 && (
            <Text style={[styles.hint, { color: c.textSecondary, paddingVertical: Spacing.md }]}>
              עוד אין כלום. תוסיף משהו למטה.
            </Text>
          )}
          {trackers.map((t, i) => (
            <View
              key={t.id}
              style={[
                styles.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
              ]}>
              <TextInput
                defaultValue={t.icon}
                placeholder="•"
                placeholderTextColor={c.textFaint}
                // Saves as you type (the web build never fires onEndEditing).
                onChangeText={(v) => updateTracker(db, t.id, { icon: v.trim().slice(0, 4) })}
                style={[styles.iconInput, { backgroundColor: c.background, color: c.text }]}
                accessibilityLabel={`סמל: ${t.name}`}
              />
              <View style={{ flex: 1 }}>
                <TextInput
                  defaultValue={t.name}
                  onChangeText={(v) => {
                    const name = v.trim();
                    if (name) updateTracker(db, t.id, { name }); // an empty name is never saved
                  }}
                  style={[styles.nameInput, { color: c.text }]}
                  accessibilityLabel="שם"
                />
                <Text style={[styles.hint, { color: c.textSecondary }]}>
                  {t.kind === 'check'
                    ? 'כן / לא'
                    : `כמות${t.unit ? ` (${t.unit})` : ''} · קפיצות של ${t.step}`}
                </Text>
              </View>
              <View style={styles.actions}>
                <Pressable
                  onPress={() => move(i, -1)}
                  disabled={i === 0}
                  hitSlop={4}
                  accessibilityLabel="להזיז למעלה">
                  <Text style={[styles.action, { color: i === 0 ? c.border : c.textSecondary }]}>↑</Text>
                </Pressable>
                <Pressable
                  onPress={() => move(i, 1)}
                  disabled={i === trackers.length - 1}
                  hitSlop={4}
                  accessibilityLabel="להזיז למטה">
                  <Text
                    style={[
                      styles.action,
                      { color: i === trackers.length - 1 ? c.border : c.textSecondary },
                    ]}>
                    ↓
                  </Text>
                </Pressable>
                <Pressable onPress={() => remove(t)} hitSlop={4} accessibilityLabel={`הסרת ${t.name}`}>
                  <Text style={[styles.action, { color: c.danger }]}>✕</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </Card>

        <Label style={{ marginTop: Spacing.lg }}>הוספת מעקב</Label>
        <AddTrackerForm onAdded={load} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const SUGGESTIONS: { name: string; icon: string; kind: TrackerKind; unit?: string; step?: number }[] = [
  { name: 'מדיטציה', icon: '🧘', kind: 'check' },
  { name: 'קריאה', icon: '📖', kind: 'number', unit: 'דק׳', step: 15 },
  { name: 'מים', icon: '💧', kind: 'number', unit: 'כוסות', step: 1 },
  { name: 'בלי אלכוהול', icon: '🚫', kind: 'check' },
  { name: 'שינה', icon: '😴', kind: 'number', unit: 'שעות', step: 0.5 },
  { name: 'דיברתי עם המשפחה', icon: '📞', kind: 'check' },
];

function AddTrackerForm({ onAdded }: { onAdded: () => void }) {
  const c = useTheme();
  const db = useDb();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [kind, setKind] = useState<TrackerKind>('check');
  const [unit, setUnit] = useState('דק׳');
  const [step, setStep] = useState('15');

  const save = async (t?: (typeof SUGGESTIONS)[number]) => {
    const n = (t?.name ?? name).trim();
    if (!n) return;
    await addTracker(db, {
      name: n,
      icon: (t?.icon ?? icon).trim().slice(0, 4),
      kind: t?.kind ?? kind,
      unit: (t?.unit ?? unit).trim() || null,
      step: t?.step ?? (parseFloat(step.replace(',', '.')) || 1),
    });
    setName('');
    setIcon('');
    onAdded();
  };

  const inputStyle = [styles.field, { backgroundColor: c.background, borderColor: c.border, color: c.text }];

  return (
    <Card style={{ gap: Spacing.md }}>
      <View style={styles.formRow}>
        <TextInput
          value={icon}
          onChangeText={setIcon}
          placeholder="🧿"
          placeholderTextColor={c.textFaint}
          style={[inputStyle, { width: 52, textAlign: 'center' }]}
          accessibilityLabel="סמל (לא חובה)"
        />
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="התאמנתי, תרגול גיטרה"
          placeholderTextColor={c.textFaint}
          style={[inputStyle, { flex: 1 }]}
          returnKeyType="done"
          onSubmitEditing={() => save()}
        />
      </View>

      <View style={[styles.segment, { backgroundColor: c.background, borderColor: c.border }]}>
        {(
          [
            ['check', 'כן / לא ✓'],
            ['number', 'כמות (למשל דקות)'],
          ] as const
        ).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => setKind(k)}
            style={[styles.segmentItem, kind === k && { backgroundColor: c.accent }]}>
            <Text
              style={{ color: kind === k ? c.onAccent : c.textSecondary, fontWeight: '600', fontSize: 14 }}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {kind === 'number' && (
        <View style={styles.formRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.hint, { color: c.textSecondary }]}>יחידה</Text>
            <TextInput
              value={unit}
              onChangeText={setUnit}
              placeholder="דק׳, עמודים, ק״מ…"
              placeholderTextColor={c.textFaint}
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>
          <View style={{ width: 110, gap: 4 }}>
            <Text style={[styles.hint, { color: c.textSecondary }]}>קפיצה ב־+/−</Text>
            <TextInput value={step} onChangeText={setStep} keyboardType="decimal-pad" style={inputStyle} />
          </View>
        </View>
      )}

      <Button title="הוספה" onPress={() => save()} disabled={!name.trim()} />

      <View style={{ gap: Spacing.sm }}>
        <Text style={[styles.hint, { color: c.textSecondary }]}>או תבחר הצעה:</Text>
        <View style={styles.chips}>
          {SUGGESTIONS.map((s) => (
            <Pressable
              key={s.name}
              onPress={() => save(s)}
              style={[styles.chip, { backgroundColor: c.secondarySoft }]}>
              <Text style={{ color: c.text, fontSize: 14 }}>
                {s.icon} {s.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.md, gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm },
  iconInput: { width: 40, height: 40, borderRadius: 10, textAlign: 'center', fontSize: 20 },
  nameInput: { fontSize: 17, paddingVertical: 2 },
  hint: { fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  action: { fontSize: 18, fontWeight: '600' },
  formRow: { flexDirection: 'row', gap: Spacing.sm },
  field: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  segment: { flexDirection: 'row', borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, padding: 3 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
});
