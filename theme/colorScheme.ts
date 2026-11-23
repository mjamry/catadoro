import { Appearance } from 'react-native';
import { colorSchemeOverride } from '../common/settings';
import { useSettingsStore } from '../state/Settings';

// Keeps Android's own light/dark mode in step with the theme setting (#91).
// The app config pins Android to light (changing it would need a new APK), so System would never
// see a dark phone; setColorScheme overrides that from JS, and null hands the choice back to the phone.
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
