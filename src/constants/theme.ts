import { Platform, useColorScheme } from 'react-native';

/** Warm "paper notebook" palette. */
export const Colors = {
  light: {
    text: '#2B2622',
    textSecondary: '#7A7067',
    textFaint: '#A99F94',
    background: '#F7F3EC',
    card: '#FFFDF9',
    border: '#E6DED2',
    accent: '#B85C38',
    accentSoft: '#F3E1D6',
    danger: '#B3261E',
  },
  dark: {
    text: '#EDE6DC',
    textSecondary: '#A39A8F',
    textFaint: '#6F675F',
    background: '#171513',
    card: '#221F1C',
    border: '#35302B',
    accent: '#E08A5F',
    accentSoft: '#3A2A21',
    danger: '#F2B8B5',
  },
} as const;

export type Palette = (typeof Colors)['light'] | (typeof Colors)['dark'];

export function useTheme(): Palette {
  const scheme = useColorScheme();
  return Colors[scheme === 'dark' ? 'dark' : 'light'];
}

export const Fonts = {
  serif: Platform.select({ ios: 'Georgia', default: 'serif' }),
  sans: Platform.select({ ios: 'System', default: 'sans-serif' }),
};

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export type Mood = 1 | 2 | 3 | 4 | 5;

export const Moods: { value: Mood; label: string; emoji: string; color: string }[] = [
  { value: 1, label: 'Rough', emoji: '☁️', color: '#7D8CA3' },
  { value: 2, label: 'Low', emoji: '🌧', color: '#9DB4C0' },
  { value: 3, label: 'Okay', emoji: '🌤', color: '#D9C27E' },
  { value: 4, label: 'Good', emoji: '☀️', color: '#E5A35C' },
  { value: 5, label: 'Great', emoji: '🌈', color: '#D9734E' },
];

export function moodInfo(mood: number | null | undefined) {
  return Moods.find((m) => m.value === mood) ?? null;
}
