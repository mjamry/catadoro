// All user settings in one place (#75): defaults, limits and how stored values are cleaned.
// Pure (only pure imports, with .ts), so it is unit tested; the store lives in state/Settings.ts.
import type { Language } from './i18n/language';
import { dictionaries } from './i18n/dictionaries.ts';
import { translate } from './i18n/translate.ts';
import { clampReminderMin, DefaultReminderMin } from './reminder.ts';
import { isCustomCoatId } from './customCat.ts';

// Same limit as CatNameMaxLength in mood.ts (checked by a test).
export const CatNameMax = 20;

export const SoundIds = [
  'catadoro_notification_1',
  'catadoro_notification_2',
  'catadoro_notification_3',
  'catadoro_notification_4',
  'catadoro_notification_5',
  'catadoro_notification_6',
  'catadoro_notification_7',
] as const;

export type SoundId = typeof SoundIds[number];
export const DefaultSound: SoundId = 'catadoro_notification_1';

// Sounds from the phone (#140): its default notification sound, none, or one picked in Android's sound list.
export const PhoneSoundIds = ['phone_default', 'silent', 'phone_custom'] as const;
export type PhoneSoundId = typeof PhoneSoundIds[number];

// What plays when a session ends: a cat sound bundled with the app, or a phone sound.
export type AlertSoundId = SoundId | PhoneSoundId;
export const AlertSoundIds: readonly AlertSoundId[] = [...SoundIds, ...PhoneSoundIds];
export const isCatSound = (sound: AlertSoundId): sound is SoundId => (SoundIds as readonly string[]).includes(sound);

// The cat's coat (#95): the original ginger tabby, then the catalogue in components/mascot/coats.ts
// (a test keeps the two lists equal; this file has no imports so node can run its tests).
export const CoatIds = [
  'classic', 'cream_tabby', 'orange_tabby', 'grey_tabby', 'brown_tabby', 'black', 'white', 'blue',
  'tuxedo', 'grey_white', 'ginger_white', 'calico', 'tortoiseshell', 'siamese', 'van', 'mask_mantle',
] as const;
export type CoatId = typeof CoatIds[number];
// A coat setting is a catalogue coat or a custom cat saved on the phone (#142): custom:<code>.
export type CoatSetting = CoatId | `custom:${string}`;

// Light (Cream), Night, or whatever the phone uses (#91).
export const ThemeIds = ['light', 'night', 'system'] as const;
export type ThemeId = typeof ThemeIds[number];

// App language (#129): System follows the phone (Polish on a Polish phone, English otherwise).
export const LanguageSettings = ['system', 'pl', 'en'] as const;
export type LanguageSettingId = typeof LanguageSettings[number];

export type Settings = {
  work: number;
  shortBreak: number;
  longBreak: number;
  sessionsPerCycle: number;
  keepScreenOn: boolean;
  catName: string;
  // The alert sound (the name is from when every choice was a channel id).
  notificationChannelId: AlertSoundId;
  // The sound picked from the phone (#140): Android's content URI and its name. Empty until one is picked.
  customSoundUri: string;
  customSoundTitle: string;
  // Vibrate with the alert (#84).
  vibrate: boolean;
  // Start the next phase when one ends (#83).
  autoStart: boolean;
  // Focus minutes per day that count as a good day; the goal line in the stats (#88).
  dailyGoalMin: number;
  theme: ThemeId;
  coat: CoatSetting;
  // The animated cat (#100), switched on from the Debug screen until it has been seen on a phone.
  animatedCat: boolean;
  language: LanguageSettingId;
  // A morning nudge from the cat at 8:00 (#58), off unless switched on.
  dailyReminder: boolean;
  // When it comes, in minutes after midnight, on a 15-minute grid (#137).
  reminderMin: number;
};

// Classic pomodoro: 25 / 5 / 15, long break after 4.
export const DefaultSettings: Settings = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  sessionsPerCycle: 4,
  keepScreenOn: false,
  catName: '',
  notificationChannelId: DefaultSound,
  customSoundUri: '',
  customSoundTitle: '',
  vibrate: true,
  autoStart: false,
  dailyGoalMin: 120,
  theme: 'light',
  coat: 'classic',
  animatedCat: false,
  language: 'system',
  dailyReminder: false,
  reminderMin: DefaultReminderMin,
};

export const Limits = {
  work: { min: 5, max: 90, step: 5 },
  shortBreak: { min: 1, max: 15, step: 1 },
  longBreak: { min: 5, max: 45, step: 5 },
  sessionsPerCycle: { min: 2, max: 8, step: 1 },
  dailyGoalMin: { min: 15, max: 600, step: 15 },
} as const;

type NumericKey = keyof typeof Limits;

export const clampSetting = (key: NumericKey, value: unknown): number => {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? parseInt(value, 10) : NaN;
  if (!Number.isFinite(n)) return DefaultSettings[key];
  const { min, max } = Limits[key];
  return Math.min(max, Math.max(min, Math.round(n)));
};

// Longest sound name kept from the phone; Android's names are short, this only guards storage.
export const SoundTitleMax = 60;

// A phone sound without its URI can't play, so it falls back to the phone's default sound.
const sanitizeSound = (value: unknown, customSoundUri: string): AlertSoundId => {
  if (!(AlertSoundIds as readonly unknown[]).includes(value)) return DefaultSettings.notificationChannelId;
  if (value === 'phone_custom' && !customSoundUri) return 'phone_default';
  return value as AlertSoundId;
};

// Turns anything read from storage into valid settings; unknown or broken values fall back to defaults.
export const sanitizeSettings = (raw: Partial<Record<keyof Settings, unknown>> | null | undefined): Settings => {
  const r = raw ?? {};
  const customSoundUri = typeof r.customSoundUri === 'string' ? r.customSoundUri.trim() : '';
  const customSoundTitle = customSoundUri && typeof r.customSoundTitle === 'string' ? r.customSoundTitle.trim().slice(0, SoundTitleMax) : '';
  return {
    work: r.work === undefined ? DefaultSettings.work : clampSetting('work', r.work),
    shortBreak: r.shortBreak === undefined ? DefaultSettings.shortBreak : clampSetting('shortBreak', r.shortBreak),
    longBreak: r.longBreak === undefined ? DefaultSettings.longBreak : clampSetting('longBreak', r.longBreak),
    sessionsPerCycle: r.sessionsPerCycle === undefined ? DefaultSettings.sessionsPerCycle : clampSetting('sessionsPerCycle', r.sessionsPerCycle),
    keepScreenOn: r.keepScreenOn === true || r.keepScreenOn === 'true',
    catName: typeof r.catName === 'string' ? r.catName.trim().slice(0, CatNameMax) : '',
    notificationChannelId: sanitizeSound(r.notificationChannelId, customSoundUri),
    customSoundUri,
    customSoundTitle,
    vibrate: r.vibrate === undefined ? DefaultSettings.vibrate : r.vibrate === true || r.vibrate === 'true',
    autoStart: r.autoStart === true || r.autoStart === 'true',
    dailyGoalMin: r.dailyGoalMin === undefined ? DefaultSettings.dailyGoalMin : clampSetting('dailyGoalMin', r.dailyGoalMin),
    theme: (ThemeIds as readonly unknown[]).includes(r.theme) ? (r.theme as ThemeId) : DefaultSettings.theme,
    coat: (CoatIds as readonly unknown[]).includes(r.coat) || isCustomCoatId(r.coat) ? (r.coat as CoatSetting) : DefaultSettings.coat,
    animatedCat: r.animatedCat === true || r.animatedCat === 'true',
    dailyReminder: r.dailyReminder === true || r.dailyReminder === 'true',
    reminderMin: r.reminderMin === undefined ? DefaultReminderMin : clampReminderMin(r.reminderMin),
    language: (LanguageSettings as readonly unknown[]).includes(r.language) ? (r.language as LanguageSettingId) : DefaultSettings.language,
  };
};

// SecureStore keys used before #75, one per setting.
export const LegacyKeys: Record<keyof Settings, string> = {
  work: 'catadoro_app_timer_work',
  shortBreak: 'catadoro_app_timer_short_break',
  longBreak: 'catadoro_app_timer_long_break',
  sessionsPerCycle: 'catadoro_sessions_per_cycle',
  keepScreenOn: 'catadoro_keep_screen_on',
  catName: 'catadoro_cat_name',
  notificationChannelId: 'catadoro_notification_sound_name',
  // Never stored before #140, so nothing is migrated.
  customSoundUri: 'catadoro_custom_sound_uri',
  customSoundTitle: 'catadoro_custom_sound_title',
  vibrate: 'catadoro_vibrate',
  autoStart: 'catadoro_auto_start',
  // Never stored before #88, so nothing is migrated.
  dailyGoalMin: 'catadoro_daily_goal',
  theme: 'catadoro_theme',
  coat: 'catadoro_coat',
  animatedCat: 'catadoro_animated_cat',
  // Never stored before #129, so nothing is migrated.
  language: 'catadoro_language',
  dailyReminder: 'catadoro_daily_reminder',
  reminderMin: 'catadoro_reminder_min',
};

// Settings from the old keys; only keys that were actually stored count (null = never set).
export const migrateLegacy = (stored: Partial<Record<keyof Settings, string | null>>): Settings => {
  const present: Partial<Record<keyof Settings, unknown>> = {};
  (Object.keys(stored) as (keyof Settings)[]).forEach(key => {
    const value = stored[key];
    if (value !== null && value !== undefined) present[key] = value;
  });
  return sanitizeSettings(present);
};

// Android fixes sound and vibration per notification channel (#84), so every sound has two channels:
// the original id (vibrates, as before, so existing choices stay valid) and a silent-vibration variant.
export const NoVibrationSuffix = '_novibrate';

// Channels for the phone sounds (#140). A picked sound gets a channel named after its URI, because
// Android can't change a channel's sound: a new pick is a new channel, and the old one is removed.
export const PhoneDefaultChannelId = 'catadoro_phone_default';
export const SilentChannelId = 'catadoro_silent';
export const CustomChannelPrefix = 'catadoro_custom_';

// Short, stable id from the sound's URI (djb2), so the same pick always maps to the same channel.
const uriHash = (uri: string): string => {
  let h = 5381;
  for (let i = 0; i < uri.length; i++) h = ((h * 33) ^ uri.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

export const customChannelBase = (uri: string): string => `${CustomChannelPrefix}${uriHash(uri)}`;

// The vibrating channel of a sound; the no-vibration channel adds NoVibrationSuffix.
export const soundChannelBase = (sound: AlertSoundId, customSoundUri = ''): string => {
  if (isCatSound(sound)) return sound;
  if (sound === 'silent') return SilentChannelId;
  if (sound === 'phone_custom' && customSoundUri) return customChannelBase(customSoundUri);
  return PhoneDefaultChannelId;
};

export const alertChannelId = (sound: AlertSoundId, vibrate: boolean, customSoundUri = ''): string => {
  const base = soundChannelBase(sound, customSoundUri);
  return vibrate ? base : `${base}${NoVibrationSuffix}`;
};

// Number of the sound in the picker: 1 … 7.
export const soundNumber = (sound: SoundId): number => SoundIds.indexOf(sound) + 1;

// Display name: "Sound 1" … "Sound 7" ("Dźwięk 1" … in Polish, #129). English by default.
export const soundName = (sound: SoundId, language: Language = 'en'): string =>
  translate(dictionaries[language]['settings.sound.name'], language, { number: soundNumber(sound) });

// What to tell Android's colour scheme for each theme choice: 'auto' = follow the phone.
// Never null: the native setColorScheme takes a non-null String and a null crashes the app (#118).
export const colorSchemeOverride = (theme: ThemeId): 'light' | 'dark' | 'auto' =>
  theme === 'night' ? 'dark' : theme === 'light' ? 'light' : 'auto';
