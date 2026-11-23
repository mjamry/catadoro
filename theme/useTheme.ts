import { useColorScheme } from 'react-native';
import { useAppStateStore } from '../state/AppState';
import { useSettingsStore } from '../state/Settings';
import {
  MascotPalette,
  ThemeColors,
  TileTone,
  breakColors,
  buttonSize,
  elevation,
  lightColors,
  mascotColors,
  nightBreakColors,
  nightColors,
  nightMascotColors,
  nightTileTones,
  radius,
  spacing,
  tileTones,
} from './tokens';

export type Theme = {
  colors: ThemeColors;
  mascot: MascotPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  buttonSize: typeof buttonSize;
  elevation: typeof elevation;
  tileTones: Record<TileTone, { background: string; icon: string }>;
  isBreak: boolean;
  isNight: boolean;
};

export const isBreakState = (state: string | undefined) =>
  state === 'shortBreak' || state === 'longBreak';

// Returns the theme for the current phase: Cream for focus/idle, mint accents during breaks,
// and the same two looks in Night (#93). "System" follows the phone's light/dark mode.
export const useTheme = (): Theme => {
  const currentState = useAppStateStore(s => s.currentState);
  const setting = useSettingsStore(s => s.theme);
  const scheme = useColorScheme();
  const isBreak = isBreakState(currentState);
  const isNight = setting === 'night' || (setting === 'system' && scheme === 'dark');

  return {
    colors: isNight ? (isBreak ? nightBreakColors : nightColors) : (isBreak ? breakColors : lightColors),
    mascot: isNight ? nightMascotColors : mascotColors,
    spacing,
    radius,
    buttonSize,
    elevation,
    tileTones: isNight ? nightTileTones : tileTones,
    isBreak,
    isNight,
  };
};
