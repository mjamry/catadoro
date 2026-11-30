import { requireOptionalNativeModule } from 'expo';

type AppNightModeModule = {
  setAppNightMode(mode: 'light' | 'dark' | 'auto'): boolean;
};

// Missing on iOS, in Expo Go and in APKs built before #139: then the splash simply follows the phone.
const native = requireOptionalNativeModule<AppNightModeModule>('AppNightMode');

// Tells Android 12+ which mode to use for this app, so the next splash matches the theme setting (#139).
export const setAppNightMode = (mode: 'light' | 'dark' | 'auto'): boolean => {
  if (!native) return false;
  try {
    return native.setAppNightMode(mode);
  } catch {
    return false;
  }
};
