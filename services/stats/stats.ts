// Statistics from the session history (#87). Pure functions, no React Native, tested in __tests__.
//
// Definitions (decided 2026-11-20):
//   Focused time  sum of actualSec of focus records, completed and partial. A session that runs
//                 over midnight is split between the days by the time spent on each side.
//   Delta         against the previous period of the same length.
//   Streak        consecutive days up to today with at least one completed focus; today without a
//                 session yet does not break it.
//   Sessions      completed focus / started focus (a focus that ran at all). Completed % is the same ratio.
//   Breaks taken  completed breaks / breaks offered.
//   Week          Monday to Sunday, local time.
// Labels take a language (English by default); names come from the dictionaries (#129).

import type { TextKey } from '../../common/i18n/dictionaries.ts';
import { text, type Language } from './text.ts';

export type StatsRecord = {
  type: 'work' | 'shortBreak' | 'longBreak';
  startedAt: number;
  endedAt: number;
  actualSec: number;
  outcome: 'completed' | 'skipped' | 'reset';
};

// Change against the previous period as a whole percent; null when there is nothing to compare with.
export const deltaPercent = (current: number, previous: number): number | null => {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

// Calendar arithmetic on local dates, so daylight saving changes (23 and 25 hour days) stay correct.
export const startOfDay = (ms: number): number => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const addDays = (ms: number, days: number): number => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
};

export const dayKey = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
};

// Monday 00:00 of the week that contains `ms`, moved by whole weeks.
export const weekStart = (ms: number, offsetWeeks = 0): number => {
  const day = startOfDay(ms);
  const sinceMonday = (new Date(day).getDay() + 6) % 7;
  return addDays(day, -sinceMonday + offsetWeeks * 7);
};

// Month (1–12) and weekday (0 = Sunday) names from the dictionaries.
const monthName = (ms: number, kind: 'monthShort' | 'monthFull' | 'monthLetter', language: Language) =>
  text(language, `stats.${kind}.${new Date(ms).getMonth() + 1}` as TextKey);
const weekdayText = (ms: number, kind: 'weekdayShort' | 'weekdayLong' | 'dayLetter', language: Language) =>
  text(language, `stats.${kind}.${new Date(ms).getDay()}` as TextKey);

// "Sep 28" (Polish "28 wrz").
export const dayMonthLabel = (ms: number, language: Language = 'en'): string =>
  text(language, 'stats.date.dayMonth', { month: monthName(ms, 'monthShort', language), day: new Date(ms).getDate() });

// "Sep 28 – 30", "Sep 28 – Oct 9", "Sep 28" (Polish "28–30 wrz", "28 wrz – 9 paź").
export const rangeLabel = (start: number, end: number, language: Language = 'en'): string => {
  const a = new Date(start);
  const b = new Date(end);
  if (start === end) return dayMonthLabel(start, language);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return text(language, 'stats.date.rangeSameMonth', { month: monthName(start, 'monthShort', language), from: a.getDate(), to: b.getDate() });
  }
  return text(language, 'stats.date.range', { from: dayMonthLabel(start, language), to: dayMonthLabel(end, language) });
};

// "Nov 2 – 8", "Oct 27 – Nov 2", with the year when it is not the current one.
export const weekLabel = (start: number, now: number, language: Language = 'en'): string => {
  const end = addDays(start, 6);
  const label = rangeLabel(start, end, language);
  const year = new Date(end).getFullYear();
  return year !== new Date(now).getFullYear() ? text(language, 'stats.date.withYear', { label, year }) : label;
};

// Seconds of focus per local day. A record that crosses midnight is shared by the time on each side.
export const focusSecondsByDay = (records: StatsRecord[]): Map<string, number> => {
  const perDay = new Map<string, number>();
  const add = (key: string, sec: number) => perDay.set(key, (perDay.get(key) ?? 0) + sec);

  for (const r of records) {
    if (r.type !== 'work' || r.actualSec <= 0) continue;
    const span = r.endedAt - r.startedAt;
    if (span <= 0) {
      add(dayKey(r.startedAt), r.actualSec);
      continue;
    }
    let from = r.startedAt;
    while (from < r.endedAt) {
      const nextMidnight = addDays(from, 1);
      const to = Math.min(r.endedAt, startOfDay(nextMidnight));
      add(dayKey(from), r.actualSec * ((to - from) / span));
      from = to;
    }
  }
  return perDay;
};

// Day keys (YYYY-MM-DD) of the days a focus session was completed on, from their start times.
export const dayKeysOf = (startTimes: number[]): string[] => Array.from(new Set(startTimes.map(dayKey)));

export const currentStreak = (focusDays: string[], now: number): number => {
  const days = new Set(focusDays);
  let cursor = startOfDay(now);
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
};

export type Granularity = 'week' | 'month' | 'year';

// First moment of the week, month or year that contains `ms`, moved by whole periods.
export const periodStart = (ms: number, granularity: Granularity, offset = 0): number => {
  const d = new Date(ms);
  if (granularity === 'week') return weekStart(ms, offset);
  if (granularity === 'month') return new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
  return new Date(d.getFullYear() + offset, 0, 1).getTime();
};

// Start of the period after the one that begins at `start`.
export const nextPeriodStart = (start: number, granularity: Granularity): number => {
  const d = new Date(start);
  if (granularity === 'week') return addDays(start, 7);
  if (granularity === 'month') return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  return new Date(d.getFullYear() + 1, 0, 1).getTime();
};

const previousPeriodStart = (start: number, granularity: Granularity): number => {
  const d = new Date(start);
  if (granularity === 'week') return addDays(start, -7);
  if (granularity === 'month') return new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
  return new Date(d.getFullYear() - 1, 0, 1).getTime();
};

// "Nov 2 – 8", "November", "November 2025", "2026" (year only when it is not the current one).
export const periodLabel = (start: number, granularity: Granularity, now: number, language: Language = 'en'): string => {
  if (granularity === 'week') return weekLabel(start, now, language);
  const d = new Date(start);
  if (granularity === 'year') return `${d.getFullYear()}`;
  const month = monthName(start, 'monthFull', language);
  return d.getFullYear() === new Date(now).getFullYear() ? month : text(language, 'stats.date.monthYear', { month, year: d.getFullYear() });
};

// One bar of the chart: a day (week and month views) or a whole month (year view).
export type BucketStat = {
  key: string;
  start: number;
  end: number;
  focusSec: number;
  sessionsStarted: number;
  sessionsCompleted: number;
  // Reached the daily goal (always true when there is no goal, and in the year view).
  goalMet: boolean;
  // The bucket has begun (today or earlier).
  elapsed: boolean;
  // Days of the bucket that have begun, for "average per day".
  elapsedDays: number;
};

export type PeriodStats = {
  granularity: Granularity;
  start: number;
  end: number;
  label: string;
  isCurrent: boolean;
  buckets: BucketStat[];
  focusSec: number;
  previousFocusSec: number;
  deltaPercent: number | null;
  sessionsStarted: number;
  sessionsCompleted: number;
  completedPercent: number | null;
  breaksOffered: number;
  breaksTaken: number;
  // Average per day that has begun (a running period is not divided by days still to come).
  avgFocusSecPerDay: number;
  // Days that reached the goal among days that have begun; 0 without a goal or in the year view.
  goalMetDays: number;
  elapsedDays: number;
  streakDays: number;
  // Nothing recorded in this period.
  isEmpty: boolean;
};

export type PeriodInput = {
  // Every record that may touch the period or the one before it (it is fine to pass more).
  records: StatsRecord[];
  // Days with a completed focus, over the whole history (for the streak).
  focusDays: string[];
  granularity: Granularity;
  // First moment of the period (see periodStart).
  start: number;
  now: number;
  // Daily goal in seconds; only week and month views use it.
  goalSec: number | null;
  // Language of the period label; English when left out.
  language?: Language;
};

const sumDays = (perDay: Map<string, number>, from: number, to: number): number => {
  let sum = 0;
  for (let day = from; day < to; day = addDays(day, 1)) sum += perDay.get(dayKey(day)) ?? 0;
  return sum;
};

export const periodStats = (input: PeriodInput): PeriodStats => {
  const { records, start, now, granularity } = input;
  const goalSec = granularity === 'year' ? null : input.goalSec;
  const end = nextPeriodStart(start, granularity);
  const today = startOfDay(now);
  const perDay = focusSecondsByDay(records);

  // Bars: days, or months for a year.
  const bounds: { start: number; end: number }[] = [];
  if (granularity === 'year') {
    for (let s = start; s < end; s = nextPeriodStart(s, 'month')) bounds.push({ start: s, end: nextPeriodStart(s, 'month') });
  } else {
    for (let s = start; s < end; s = addDays(s, 1)) bounds.push({ start: s, end: addDays(s, 1) });
  }
  const buckets: BucketStat[] = bounds.map(b => {
    const focusSec = sumDays(perDay, b.start, b.end);
    let elapsedDays = 0;
    for (let day = b.start; day < b.end && day <= today; day = addDays(day, 1)) elapsedDays++;
    return {
      key: dayKey(b.start),
      start: b.start,
      end: b.end,
      focusSec,
      sessionsStarted: 0,
      sessionsCompleted: 0,
      goalMet: goalSec === null ? true : focusSec >= goalSec,
      elapsed: b.start <= today,
      elapsedDays,
    };
  });
  const bucketOf = (ms: number) => buckets.find(b => ms >= b.start && ms < b.end);

  let breaksOffered = 0;
  let breaksTaken = 0;
  for (const r of records) {
    if (r.startedAt < start || r.startedAt >= end) continue;
    if (r.type === 'work') {
      const bucket = bucketOf(r.startedAt);
      if (!bucket) continue;
      if (r.outcome === 'completed') bucket.sessionsCompleted++;
      if (r.outcome === 'completed' || r.actualSec > 0) bucket.sessionsStarted++;
    } else {
      breaksOffered++;
      if (r.outcome === 'completed') breaksTaken++;
    }
  }

  const focusSec = buckets.reduce((sum, b) => sum + b.focusSec, 0);
  const previousFocusSec = sumDays(perDay, previousPeriodStart(start, granularity), start);
  const sessionsStarted = buckets.reduce((sum, b) => sum + b.sessionsStarted, 0);
  const sessionsCompleted = buckets.reduce((sum, b) => sum + b.sessionsCompleted, 0);
  const elapsedDays = Math.max(1, buckets.reduce((sum, b) => sum + b.elapsedDays, 0));

  return {
    granularity,
    start,
    end,
    label: periodLabel(start, granularity, now, input.language),
    isCurrent: today >= start && today < end,
    buckets,
    focusSec,
    previousFocusSec,
    deltaPercent: deltaPercent(focusSec, previousFocusSec),
    sessionsStarted,
    sessionsCompleted,
    completedPercent: sessionsStarted > 0 ? Math.round((sessionsCompleted / sessionsStarted) * 100) : null,
    breaksOffered,
    breaksTaken,
    avgFocusSecPerDay: focusSec / elapsedDays,
    goalMetDays: goalSec === null ? 0 : buckets.filter(b => b.elapsed && b.goalMet).length,
    elapsedDays,
    streakDays: currentStreak(input.focusDays, now),
    isEmpty: focusSec === 0 && sessionsStarted === 0 && breaksOffered === 0,
  };
};

// "Tue", "T", "Tuesday", "Nov", "N" (Polish "Wt", "W", "wtorek", "lis", "L").
export const weekdayName = (ms: number, language: Language = 'en'): string => weekdayText(ms, 'weekdayShort', language);
export const dayLetter = (ms: number, language: Language = 'en'): string => weekdayText(ms, 'dayLetter', language);
export const weekdayLong = (ms: number, language: Language = 'en'): string => weekdayText(ms, 'weekdayLong', language);
export const monthShort = (ms: number, language: Language = 'en'): string => monthName(ms, 'monthShort', language);
export const monthLetter = (ms: number, language: Language = 'en'): string => monthName(ms, 'monthLetter', language);
export const dayOfMonth = (ms: number): number => new Date(ms).getDate();
