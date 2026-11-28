import { Platform, useColorScheme } from 'react-native';

/**
 * Palette built from:
 *   Etruscan Red #C55347 · Ecru #C2AE93 · Madder Brown #762C19 · Taupe Brown #7A4456
 */
export const Palette = {
  etruscan: '#C55347',
  ecru: '#C2AE93',
  madder: '#762C19',
  taupe: '#7A4456',
} as const;

export const Colors = {
  light: {
    text: '#2E1A14',
    textSecondary: '#7A5F55',
    textFaint: '#AD9A8C',
    background: '#F4EEE6',
    card: '#FFFBF6',
    border: '#E3D7C7',
    accent: Palette.etruscan,
    accentSoft: '#F2DED8',
    secondary: Palette.taupe,
    secondarySoft: '#EDE1E5',
    danger: Palette.madder,
  },
  dark: {
    text: '#F1E7DC',
    textSecondary: Palette.ecru,
    textFaint: '#7D6A5E',
    background: '#1C1412',
    card: '#271C19',
    border: '#3D2C27',
    accent: '#D86A5D',
    accentSoft: '#4A2620',
    secondary: '#B57A8F',
    secondarySoft: '#3A2530',
    danger: '#E59A8C',
  },
} as const;

export type ThemeColors = (typeof Colors)['light'] | (typeof Colors)['dark'];

export function useTheme(): ThemeColors {
  const scheme = useColorScheme();
  return Colors[scheme === 'dark' ? 'dark' : 'light'];
}

export const Fonts = {
  // Georgia has no Hebrew glyphs; the iOS system font has a good Hebrew face.
  serif: Platform.select({ ios: 'System', default: 'sans-serif' }),
  sans: Platform.select({ ios: 'System', default: 'sans-serif' }),
};

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export type Mood = 1 | 2 | 3 | 4 | 5;

/** Mood scale runs from cool taupe (rough) to deep madder (great). */
export const Moods: { value: Mood; label: string; emoji: string; color: string; onColor: string }[] = [
  { value: 1, label: 'קשה', emoji: '☁️', color: Palette.taupe, onColor: '#FFFFFF' },
  { value: 2, label: 'ירוד', emoji: '🌧', color: '#A98A8F', onColor: '#FFFFFF' },
  { value: 3, label: 'בסדר', emoji: '🌤', color: Palette.ecru, onColor: '#2E1A14' },
  { value: 4, label: 'טוב', emoji: '☀️', color: Palette.etruscan, onColor: '#FFFFFF' },
  { value: 5, label: 'מעולה', emoji: '🌈', color: Palette.madder, onColor: '#FFFFFF' },
];

export function moodInfo(mood: number | null | undefined) {
  return Moods.find((m) => m.value === mood) ?? null;
}
