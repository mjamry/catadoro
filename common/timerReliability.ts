// Timer reliability (#112): how late the end-of-phase alert arrived compared to the planned end.
// Pure, so the bucket rules are unit tested; sending lives in services/analytics/timerReliability.ts.

// Where the delivery time came from:
// foreground = the alert arrived while the app was open,
// tray = the app came back after the end and found the alert in the notification tray.
export type AlertSource = 'foreground' | 'tray';

// notFound = back after the end, but the alert is not in the tray: it never came, or it was swiped away.
export type GapBucket = 'onTime' | 'under1m' | '1to5m' | 'over5m' | 'notFound';

// Android batches inexact alarms by a few seconds even when all is well.
export const OnTimeMs = 10_000;
// Longer gaps are all "over 5 min"; the exact seconds stop mattering and could hint at habits.
export const MaxGapSec = 3600;

// Seconds between the planned end and the delivery; an alert that came early counts as 0.
export const gapSeconds = (plannedEndMs: number, deliveredAtMs: number): number =>
  Math.min(MaxGapSec, Math.max(0, Math.round((deliveredAtMs - plannedEndMs) / 1000)));

export const gapBucket = (plannedEndMs: number, deliveredAtMs: number | null): GapBucket => {
  if (deliveredAtMs === null || !Number.isFinite(deliveredAtMs)) return 'notFound';
  const gap = deliveredAtMs - plannedEndMs;
  if (gap <= OnTimeMs) return 'onTime';
  if (gap < 60_000) return 'under1m';
  if (gap <= 5 * 60_000) return '1to5m';
  return 'over5m';
};

// The delivery time of our alert among the notifications in the tray, or null if it isn't there.
export const deliveredAt = (presented: { id: string; date: number }[], alertId: string): number | null => {
  if (!alertId) return null;
  const match = presented.find(n => n.id === alertId);
  return match && Number.isFinite(match.date) && match.date > 0 ? match.date : null;
};

// The phone maker as it may be sent: lower case, short, letters, digits and dashes only.
export const makerName = (raw: unknown): string => {
  if (typeof raw !== 'string') return 'unknown';
  const clean = raw.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 24);
  return clean || 'unknown';
};
