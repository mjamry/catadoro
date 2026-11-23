// Design tokens for the redesign (#73). Colours come from the UX proposal mockups.
// Screens read colours through useTheme(), never directly from this palette.

export const palette = {
  cream: '#FFF4E6',
  white: '#FFFFFF',
  sand: '#FBEBD6',
  line: '#EAD9C3',
  ink: '#2B1E16',
  inkMuted: '#6B5A4E',
  inkFaint: '#BFAFA2',
  tomato: '#D9402F',
  tomatoSoft: '#FBDCD5',
  mintBackground: '#EAF7F0',
  mintSoft: '#D7F0E3',
  mint: '#1F7A55',
  // Text-safe tones for the change pill (AA on their soft backgrounds).
  mintText: '#1B6B4A',
  tomatoText: '#B5301F',
} as const;

// Night (#93): warm dark browns, coral instead of tomato, light mint for breaks.
export const nightPalette = {
  background: '#1E1714',
  surface: '#2A201B',
  sand: '#352922',
  line: '#4A3B33',
  ink: '#F6EDE4',
  inkMuted: '#BFAFA2',
  inkFaint: '#8A7A6E',
  coral: '#EE6A55',
  coralSoft: '#4A2620',
  coralText: '#F58A78',
  mintBackground: '#14231C',
  mintSoft: '#1F3A2E',
  mint: '#6FCF9F',
} as const;

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  line: string;
  text: string;
  textMuted: string;
  textDisabled: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  // The wordmark's red "a": the same in focus and break looks.
  brand: string;
  // Good / bad change (the pill next to the total in stats), readable on their soft backgrounds.
  positive: string;
  positiveSoft: string;
  negative: string;
  negativeSoft: string;
};

// Cream look used while focusing and when idle.
export const lightColors: ThemeColors = {
  background: palette.cream,
  surface: palette.white,
  surfaceMuted: palette.sand,
  line: palette.line,
  text: palette.ink,
  textMuted: palette.inkMuted,
  textDisabled: palette.inkFaint,
  accent: palette.tomato,
  accentSoft: palette.tomatoSoft,
  onAccent: palette.white,
  brand: palette.tomato,
  positive: palette.mintText,
  positiveSoft: palette.mintSoft,
  negative: palette.tomatoText,
  negativeSoft: palette.tomatoSoft,
};

// Applied automatically during short and long breaks (not a selectable theme).
export const breakColors: ThemeColors = {
  ...lightColors,
  background: palette.mintBackground,
  accent: palette.mint,
  accentSoft: palette.mintSoft,
};

// Night look used while focusing and when idle.
export const nightColors: ThemeColors = {
  background: nightPalette.background,
  surface: nightPalette.surface,
  surfaceMuted: nightPalette.sand,
  line: nightPalette.line,
  text: nightPalette.ink,
  textMuted: nightPalette.inkMuted,
  textDisabled: nightPalette.inkFaint,
  accent: nightPalette.coral,
  accentSoft: nightPalette.coralSoft,
  // Dark text on coral: white would only reach 3:1.
  onAccent: nightPalette.background,
  brand: nightPalette.coral,
  positive: nightPalette.mint,
  positiveSoft: nightPalette.mintSoft,
  negative: nightPalette.coralText,
  negativeSoft: nightPalette.coralSoft,
};

// Night, during breaks.
export const nightBreakColors: ThemeColors = {
  ...nightColors,
  background: nightPalette.mintBackground,
  accent: nightPalette.mint,
  accentSoft: nightPalette.mintSoft,
  onAccent: nightPalette.mintBackground,
};

// Icon tiles in settings rows: tomato for focus-related rows, mint for break-related ones.
export const tileTones = {
  focus: { background: palette.tomatoSoft, icon: palette.tomato },
  break: { background: palette.mintSoft, icon: palette.mint },
} as const;

export type TileTone = keyof typeof tileTones;

export const nightTileTones: Record<TileTone, { background: string; icon: string }> = {
  focus: { background: nightPalette.coralSoft, icon: nightPalette.coral },
  break: { background: nightPalette.mintSoft, icon: nightPalette.mint },
};

export type MascotPalette = {
  fur: string;
  stripes: string;
  ears: string;
  // Outline and the face lines (eyes, mouth, whiskers).
  ink: string;
  // Pupils stay dark in every theme.
  pupil: string;
  // The eyes: white by day, amber at night.
  eyes: string;
  // The progress track around the head.
  rim: string;
};

// Mascot colours: default ginger tabby coat.
export const mascotColors: MascotPalette = {
  fur: '#FCE6C8',
  stripes: '#EE9A45',
  ears: '#F6B3A6',
  ink: palette.ink,
  pupil: palette.ink,
  eyes: palette.white,
  rim: palette.line,
};

// Dark-fur cat for Night: light outline and face lines, amber eyes (#93).
export const nightMascotColors: MascotPalette = {
  fur: '#4B3A30',
  stripes: '#6B4B35',
  ears: '#8A4F48',
  ink: nightPalette.ink,
  pupil: '#2A2321',
  eyes: '#F2B84B',
  rim: nightPalette.line,
};

export const spacing = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  s: 8,
  m: 12,
  l: 16,
  xl: 20,
  pill: 999,
} as const;

export const buttonSize = {
  primary: 72,
  secondary: 56,
  header: 48,
} as const;

// Soft shadow used by cards and round buttons.
export const elevation = {
  card: {
    elevation: 3,
    shadowColor: palette.ink,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
} as const;
