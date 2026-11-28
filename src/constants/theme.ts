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
  // Light: Ecru page, Madder Brown text, Etruscan Red actions, Taupe Brown secondary.
  light: {
    text: Palette.madder,
    textSecondary: Palette.taupe,
    textFaint: '#9C7B84',
    background: Palette.ecru,
    card: '#F6EFE6',
    border: '#D9C7B0',
    accent: Palette.etruscan,
    accentSoft: '#EFD3CB',
    link: Palette.madder,
    secondary: Palette.taupe,
    secondarySoft: '#EADCE0',
    danger: Palette.madder,
    bar: Palette.madder,
    barActive: '#FFFFFF',
    barInactive: Palette.ecru,
  },
  // Dark: deep Madder page, Ecru text.
  dark: {
    text: '#F1E6D8',
    textSecondary: Palette.ecru,
    textFaint: '#8A7466',
    background: '#2B1610',
    card: '#3C211A',
    border: '#553029',
    accent: Palette.etruscan,
    accentSoft: '#5A2A22',
    link: '#E8A094',
    secondary: Palette.taupe,
    secondarySoft: '#4A2A33',
    danger: '#E59A8C',
    bar: Palette.madder,
    barActive: '#FFFFFF',
    barInactive: Palette.ecru,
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
