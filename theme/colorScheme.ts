import { Appearance } from 'react-native';
import { colorSchemeOverride } from '../common/settings';
import { useSettingsStore } from '../state/Settings';

// Keeps Android's own light/dark mode in step with the theme setting (#91).
// Android starts in the phone's own mode (userInterfaceStyle "automatic", #94); setColorScheme then
// forces Light or Night from JS, and 'auto' hands the choice back to the phone.
export const syncColorScheme = () => {
  const apply = (theme: Parameters<typeof colorSchemeOverride>[0]) => {
    try {
      Appearance.setColorScheme(colorSchemeOverride(theme));
    } catch {
      // Not available: the theme still follows the setting, only "System" can't see the phone.
    }
  };
  apply(useSettingsStore.getState().theme);
  return useSettingsStore.subscribe((state, previous) => {
    if (state.theme !== previous.theme) apply(state.theme);
  });
};
