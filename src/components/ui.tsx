import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { Fonts, Moods, Spacing, useTheme, type Mood } from '@/constants/theme';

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

export function MoodPicker({
  value,
  onChange,
  compact,
}: {
  value: Mood | null;
  onChange: (m: Mood | null) => void;
  compact?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={styles.moodRow}>
      {Moods.map((m) => {
        const selected = value === m.value;
        return (
          <Pressable
            key={m.value}
            accessibilityRole="button"
            accessibilityLabel={`מצב רוח: ${m.label}`}
            accessibilityState={{ selected }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onChange(selected ? null : m.value);
            }}
            style={[
              styles.moodItem,
              {
                backgroundColor: selected ? m.color : c.card,
                borderColor: selected ? m.color : c.border,
              },
            ]}>
            <Text style={{ fontSize: compact ? 20 : 24 }}>{m.emoji}</Text>
            {!compact && (
              <Text style={[styles.moodLabel, { color: selected ? m.onColor : c.textSecondary }]}>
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
    fontFamily: Fonts.sans,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  moodRow: { flexDirection: 'row', gap: Spacing.sm },
  moodItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 2,
  },
  moodLabel: { fontSize: 11, fontWeight: '600' },
});
