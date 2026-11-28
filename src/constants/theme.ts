import { useColorScheme } from 'react-native';

/**
 * "Relaxing, dark": espresso browns, light leaf green, beige text, and the
 * silvery grey-green of זוטא לבנה (white-leaf savory).
 */
export const Palette = {
  espresso: '#1E1712', // page
  bark: '#2A211A', // cards
  soil: '#16110D', // tab bar
  root: '#3A2E25', // borders
  beige: '#E8DCC6', // text
  sand: '#B9AD98', // secondary text
  leaf: '#A3C293', // light green: actions
  zuta: '#A9B3A2', // זוטא לבנה: secondary
  moss: '#6E9462', // deep green
  clay: '#D9957C', // warnings / delete
} as const;

// One look, always dark (the app ignores the phone's light/dark setting).
const dark = {
  text: Palette.beige,
  textSecondary: Palette.sand,
  textFaint: '#857A6B',
  background: Palette.espresso,
  card: Palette.bark,
  border: Palette.root,
  accent: Palette.leaf,
  onAccent: Palette.espresso,
  accentSoft: '#33402D',
  link: Palette.leaf,
  secondary: Palette.zuta,
  onSecondary: Palette.espresso,
  secondarySoft: '#343A31',
  danger: Palette.clay,
  bar: Palette.soil,
  barActive: Palette.leaf,
  barInactive: Palette.sand,
};

export const Colors = { light: dark, dark } as const;

export type ThemeColors = typeof dark;

export function useTheme(): ThemeColors {
  const scheme = useColorScheme();
  return Colors[scheme === 'dark' ? 'dark' : 'light'];
}

/**
 * Fonts (loaded in src/app/_layout.tsx, files in assets/fonts):
 *  - title: Drugulin CLM Bold (Culmus project, GPL-2) — headings
 *  - body / bodyBold: Miriam Libre (OFL) — everything else
 * The Text wrapper in src/components/text.tsx applies body fonts automatically.
 */
export const Fonts = {
  title: 'DrugulinCLM-Bold',
  body: 'MiriamLibre-Regular',
  bodyBold: 'MiriamLibre-Bold',
};

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export type Mood = 1 | 2 | 3 | 4 | 5;

/** Mood scale runs from dark earth (rough) to deep green (great). */
export const Moods: { value: Mood; label: string; emoji: string; color: string; onColor: string }[] = [
  { value: 1, label: 'קשה', emoji: '☁️', color: '#5E4A3D', onColor: Palette.beige },
  { value: 2, label: 'ירוד', emoji: '🌧', color: '#8B7B68', onColor: Palette.espresso },
  { value: 3, label: 'בסדר', emoji: '🌤', color: Palette.zuta, onColor: Palette.espresso },
  { value: 4, label: 'טוב', emoji: '☀️', color: Palette.leaf, onColor: Palette.espresso },
  { value: 5, label: 'מעולה', emoji: '🌈', color: Palette.moss, onColor: Palette.espresso },
];

export function moodInfo(mood: number | null | undefined) {
  return Moods.find((m) => m.value === mood) ?? null;
}
