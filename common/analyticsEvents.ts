// Anonymous usage events (#109). A fixed list, so nothing personal or free-form can slip in.
// Pure, so the shaping rules are unit tested.

import type { AlertSource, GapBucket } from './timerReliability';

export type Phase = 'work' | 'shortBreak' | 'longBreak';

export type AnalyticsEvent =
  | { name: 'app.open' }
  | { name: 'analytics.opted_in' }
  | { name: 'session.started'; attributes: { phase: Phase; plannedMin: number; auto: boolean } }
  | { name: 'session.paused'; attributes: { phase: Phase; progressPct: number } }
  | { name: 'session.completed'; attributes: { phase: Phase; plannedMin: number; focusInCycle: number } }
  | { name: 'session.extended'; attributes: { phase: Phase } }
  | { name: 'session.reset'; attributes: { phase: Phase; progressPct: number } }
  | { name: 'session.skipped'; attributes: { phase: Phase; progressPct: number; started: boolean } }
  | { name: 'stats.viewed'; attributes: { period: 'week' | 'month' | 'year' } }
  | { name: 'settings.changed'; attributes: { key: SettingKey; value: string | number | boolean } }
  | { name: 'update.card_shown'; attributes: { version: string } }
  | { name: 'update.card_dismissed'; attributes: { version: string; count: number } }
  | { name: 'update.whats_new_opened'; attributes: { version: string; source: 'card' | 'settings' | 'forced' } }
  | { name: 'update.download_started'; attributes: { version: string; mobileData: boolean } }
  | { name: 'update.install_started'; attributes: { version: string } }
  // Timer reliability (#112): how late the end-of-phase alert came, with what may explain it.
  | { name: 'timer.alert'; attributes: TimerAlertAttributes };

export type OnOff = 'on' | 'off' | 'unknown';

export type TimerAlertAttributes = {
  phase: Phase;
  bucket: GapBucket;
  gapSec: number;
  source: AlertSource;
  android: number;
  maker: string;
  batterySaver: OnOff;
  // Android's battery optimisation for this app (Doze may hold alarms back).
  batteryOptimized: OnOff;
};

export type SettingKey =
  | 'work' | 'shortBreak' | 'longBreak' | 'sessionsPerCycle'
  | 'keepScreenOn' | 'sound' | 'catName' | 'vibrate' | 'autoStart' | 'dailyGoalMin' | 'theme' | 'coat' | 'language' | 'dailyReminder' | 'reminderMin';

export const isPhase = (state: string | undefined): state is Phase =>
  state === 'work' || state === 'shortBreak' || state === 'longBreak';

// Progress in quarters (0, 25, 50, 75, 100) instead of exact values.
export const progressBucket = (fraction: number): number => {
  if (!Number.isFinite(fraction)) return 0;
  const clamped = Math.min(1, Math.max(0, fraction));
  return Math.floor(clamped * 4) * 25;
};

// Setting values as they may be sent: numbers and switches as they are, the cat's name only as set / not set.
export const settingValue = (key: SettingKey, value: unknown): string | number | boolean => {
  if (key === 'catName') return typeof value === 'string' && value.trim() !== '' ? 'set' : 'empty';
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return String(value).slice(0, 40);
};

// Settings that differ between two snapshots, as events (sent once when leaving Settings).
export const changedSettings = (
  before: Partial<Record<SettingKey, unknown>>,
  after: Partial<Record<SettingKey, unknown>>,
): AnalyticsEvent[] =>
  (Object.keys(after) as SettingKey[])
    .filter(key => before[key] !== after[key])
    .map(key => ({ name: 'settings.changed', attributes: { key, value: settingValue(key, after[key]) } }));
