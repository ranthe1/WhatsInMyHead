import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { Moods, Spacing, cleanMoods, useTheme, type Mood } from '@/constants/theme';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  return <Text style={[styles.label, { color: c.text }, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const c = useTheme();
  const bg = variant === 'primary' ? c.accent : variant === 'secondary' ? c.secondary : 'transparent';
  const fg = variant === 'ghost' ? c.link : variant === 'primary' ? c.onAccent : c.onSecondary;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}>
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

/** Day moods: pick any that fit; tap again to remove. */
export function MoodPicker({
  value,
  onChange,
  compact,
}: {
  value: Mood[];
  onChange: (moods: Mood[]) => void;
  compact?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={[styles.moodGrid, compact && styles.moodGridCompact]}>
      {Moods.map((m) => {
        const selected = value.includes(m.id);
        return (
          <Pressable
            key={m.id}
            accessibilityRole="checkbox"
            accessibilityLabel={m.label}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onChange(selected ? value.filter((x) => x !== m.id) : cleanMoods([...value, m.id]));
            }}
            style={[
              styles.moodItem,
              compact && styles.moodItemCompact,
              {
                backgroundColor: selected ? c.accentSoft : c.card,
                borderColor: selected ? c.accent : c.border,
              },
            ]}>
            <Text
              style={[
                styles.moodEmoji,
                compact && { fontSize: 22 },
                !selected && value.length > 0 && styles.moodDim,
              ]}>
              {m.id}
            </Text>
            {!compact && (
              <Text
                style={[styles.moodLabel, { color: selected ? c.text : c.textSecondary }]}
                numberOfLines={1}>
                {m.label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  button: {
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  moodGridCompact: { gap: 6 },
  moodItem: {
    width: '22.6%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 3,
  },
  moodItemCompact: { width: '11%', paddingVertical: 8, borderRadius: 12 },
  moodEmoji: { fontSize: 26 },
  // Once something is picked, unpicked options fade back a little.
  moodDim: { opacity: 0.55 },
  moodLabel: { fontSize: 12, fontWeight: '600' },
});
