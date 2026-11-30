import { Appearance } from 'react-native';
import { colorSchemeOverride } from '../common/settings';
import { setAppNightMode } from '../modules/app-night-mode';
import { useSettingsStore } from '../state/Settings';

// Keeps Android's own light/dark mode in step with the theme setting (#91).
// Android starts in the phone's own mode (userInterfaceStyle "automatic", #94); setColorScheme then
// forces Light or Night from JS, and 'auto' hands the choice back to the phone.
export const syncColorScheme = () => {
  const apply = (theme: Parameters<typeof colorSchemeOverride>[0]) => {
    const scheme = colorSchemeOverride(theme);
    try {
      Appearance.setColorScheme(scheme);
    } catch {
      // Not available: the theme still follows the setting, only "System" can't see the phone.
    }
    // Android 12+ also remembers it for the splash at the next start (#139).
    setAppNightMode(scheme);
  };
  apply(useSettingsStore.getState().theme);
  return useSettingsStore.subscribe((state, previous) => {
    if (state.theme !== previous.theme) apply(state.theme);
  });
};
