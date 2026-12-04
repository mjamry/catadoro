import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Storage from 'expo-sqlite/kv-store';
import * as SecureStore from 'expo-secure-store';
import { CatNameMax, DefaultSettings, LegacyKeys, Settings, AlertSoundId, SoundTitleMax, ThemeId, LanguageSettingId, CoatSetting, clampSetting, migrateLegacy, sanitizeSettings } from '../common/settings';
import { clampReminderMin } from '../common/reminder';

// All user settings in one persisted store (#75), in the app's SQLite key-value store.
// Reads are synchronous, so settings are there before the first screen renders.
const StorageKey = 'catadoro_settings';

type SettingsStore = Settings & {
  // False only on the first start after the update, while the old SecureStore values are moved over.
  ready: boolean;
  setWork: (value: number) => void;
  setShortBreak: (value: number) => void;
  setLongBreak: (value: number) => void;
  setSessionsPerCycle: (value: number) => void;
  setKeepScreenOn: (value: boolean) => void;
  // Kept as typed while editing; trimmed when used and when restored.
  setCatName: (value: string) => void;
  setNotificationChannelId: (value: AlertSoundId) => void;
  // A sound picked from the phone (#140) becomes the alert sound.
  setCustomSound: (uri: string, title: string) => void;
  setVibrate: (value: boolean) => void;
  setAutoStart: (value: boolean) => void;
  setDailyGoalMin: (value: number) => void;
  setTheme: (value: ThemeId) => void;
  setCoat: (value: CoatSetting) => void;
  setAnimatedCat: (value: boolean) => void;
  setLanguage: (value: LanguageSettingId) => void;
  setDailyReminder: (value: boolean) => void;
  setReminderMin: (value: number) => void;
};

const syncStorage = {
  getItem: (key: string) => Storage.getItemSync(key),
  setItem: (key: string, value: string) => Storage.setItemSync(key, value),
  removeItem: (key: string) => {
    Storage.removeItemSync(key);
  },
};

const hadStoredSettings = (() => {
  try {
    return Storage.getItemSync(StorageKey) !== null;
  } catch {
    return false;
  }
})();

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DefaultSettings,
      ready: hadStoredSettings,
      setWork: (value) => set({ work: clampSetting('work', value) }),
      setShortBreak: (value) => set({ shortBreak: clampSetting('shortBreak', value) }),
      setLongBreak: (value) => set({ longBreak: clampSetting('longBreak', value) }),
      setSessionsPerCycle: (value) => set({ sessionsPerCycle: clampSetting('sessionsPerCycle', value) }),
      setKeepScreenOn: (value) => set({ keepScreenOn: value }),
      setCatName: (value) => set({ catName: value.slice(0, CatNameMax) }),
      setNotificationChannelId: (value) => set({ notificationChannelId: value }),
      setCustomSound: (uri, title) => set({ notificationChannelId: 'phone_custom', customSoundUri: uri, customSoundTitle: title.trim().slice(0, SoundTitleMax) }),
      setVibrate: (value) => set({ vibrate: value }),
      setAutoStart: (value) => set({ autoStart: value }),
      setDailyGoalMin: (value) => set({ dailyGoalMin: clampSetting('dailyGoalMin', value) }),
      setTheme: (value) => set({ theme: value }),
      setCoat: (value) => set({ coat: value }),
      setAnimatedCat: (value) => set({ animatedCat: value }),
      setLanguage: (value) => set({ language: value }),
      setDailyReminder: (value) => set({ dailyReminder: value }),
      setReminderMin: (value) => set({ reminderMin: clampReminderMin(value) }),
    }),
    {
      name: StorageKey,
      version: 1,
      storage: createJSONStorage(() => syncStorage),
      partialize: ({ work, shortBreak, longBreak, sessionsPerCycle, keepScreenOn, catName, notificationChannelId, customSoundUri, customSoundTitle, vibrate, autoStart, dailyGoalMin, theme, coat, animatedCat, language, dailyReminder, reminderMin }) =>
        ({ work, shortBreak, longBreak, sessionsPerCycle, keepScreenOn, catName, notificationChannelId, customSoundUri, customSoundTitle, vibrate, autoStart, dailyGoalMin, theme, coat, animatedCat, language, dailyReminder, reminderMin }),
      // Whatever is stored is cleaned on the way in (ranges, unknown sounds, long names).
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted as Partial<Settings>) }),
    },
  ),
);

// One-time move from the per-key SecureStore values used before #75, then those keys are deleted.
const migrateFromSecureStore = async () => {
  const keys = Object.keys(LegacyKeys) as (keyof Settings)[];
  const values = await Promise.all(keys.map(key => SecureStore.getItemAsync(LegacyKeys[key]).catch(() => null)));
  const stored = Object.fromEntries(keys.map((key, i) => [key, values[i]])) as Partial<Record<keyof Settings, string | null>>;
  useSettingsStore.setState({ ...migrateLegacy(stored), ready: true });
  await Promise.all(keys.map(key => SecureStore.deleteItemAsync(LegacyKeys[key]).catch(() => undefined)));
};

if (!hadStoredSettings) {
  migrateFromSecureStore().catch(() => useSettingsStore.setState({ ready: true }));
}
