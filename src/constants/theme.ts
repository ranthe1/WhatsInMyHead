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

/**
 * Day moods are options, not a scale: pick one (or none) per day.
 * The emoji itself is what gets stored.
 */
export const Moods = [
  { id: '😁', label: 'יום טוב' },
  { id: '🤓', label: 'ראש בוגר' },
  { id: '😕', label: 'לא משהו' },
  { id: '🤯', label: 'הזיה' },
  { id: '🙄', label: 'שעמום' },
  { id: '🫩', label: 'עייף' },
  { id: '💩', label: 'חרא' },
  { id: '😡', label: 'מתסכל' },
  { id: '👑', label: 'מצוין' },
] as const;

export type Mood = (typeof Moods)[number]['id'];

const MOOD_IDS = new Set<string>(Moods.map((m) => m.id));

/** Keeps at most one known mood per day (the first one saved). */
export function cleanMoods(v: unknown): Mood[] {
  if (!Array.isArray(v)) return [];
  const first = v.find((x): x is Mood => typeof x === 'string' && MOOD_IDS.has(x));
  return first ? [first] : [];
}

export function isMood(v: unknown): v is Mood {
  return typeof v === 'string' && MOOD_IDS.has(v);
}

export function moodLabel(id: Mood): string {
  return Moods.find((m) => m.id === id)?.label ?? '';
}

/** The old 1–5 scale, mapped onto the new options (only used when upgrading saved data). */
export function moodsFromLegacy(level: unknown): Mood[] {
  if (level === 4 || level === 5) return ['😁'];
  if (level === 1 || level === 2) return ['😕'];
  return [];
}
