// Daily reminder plan (#137). Pure, so the rules are unit tested.
// The reminder comes at the chosen time on every day without a completed focus. Days ahead are scheduled
// in advance (so it still works when the app stays closed), and the plan is made again when the app opens
// and after each finished focus, which drops today's reminder.

export const DaysAhead = 14;
export const ReminderStepMin = 15;
export const DefaultReminderMin = 8 * 60;

// Minutes after midnight, on the 15-minute grid, within the day.
export const clampReminderMin = (value: unknown): number => {
  const n = Number(value);
  if (!Number.isFinite(n)) return DefaultReminderMin;
  const stepped = Math.round(n / ReminderStepMin) * ReminderStepMin;
  return Math.min(24 * 60 - ReminderStepMin, Math.max(0, stepped));
};

// "8:00", "17:45".
export const reminderTimeLabel = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

// The times (ms) to remind at: the next `days` days at `minutes` after midnight, local time,
// skipping times already past and today when a focus is already done.
export const reminderTimes = (now: number, minutes: number, focusDoneToday: boolean, days = DaysAhead): number[] => {
  const times: number[] = [];
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  for (let day = 0; day < days; day++) {
    const at = new Date(midnight);
    at.setDate(midnight.getDate() + day);
    at.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    if (at.getTime() <= now) continue;
    if (day === 0 && focusDoneToday) continue;
    times.push(at.getTime());
  }
  return times;
};
