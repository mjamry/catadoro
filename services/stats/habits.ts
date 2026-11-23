// Habits and records (#90): when and how regularly you focus, and your best results.
// Pure functions, tested in __tests__. Builds on the same definitions as stats.ts.

import type { StatsRecord } from './stats.ts';
import { addDays, dayKey, focusSecondsByDay, monthShort, startOfDay, weekStart, weekdayName } from './stats.ts';

export const HeatmapWeeks = 12;
// The hour chart covers 6am to 11pm; focus outside it still counts in the shares.
export const FirstHour = 6;
export const LastHour = 23;
// A day counts as "shown up" with at least a minute of focus.
const MinShowUpSec = 60;
// The insight needs at least two weeks of history.
const InsightMinDays = 14;

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export type HeatCell = {
  key: string;
  start: number;
  level: HeatLevel;
  focusSec: number;
  future: boolean;
  today: boolean;
};

export type Heatmap = {
  // 12 columns (weeks, oldest first), each with 7 cells Monday to Sunday.
  weeks: HeatCell[][];
  // Where a new month begins: column index and its name.
  monthMarks: { column: number; label: string }[];
  daysWithFocus: number;
  // Days of the window that have begun ("52 of 78 days").
  elapsedDays: number;
};

export type HourShares = {
  // Share (0..1) of all focus time in each hour FirstHour..LastHour.
  shares: number[];
  // First hour of the busiest two-hour window; null without data.
  peakStartHour: number | null;
  // Share of all focus time inside that window.
  peakShare: number;
};

export type Insight = {
  // "Mornings", "Afternoons" or "Evenings"
  daypart: string;
  peakPercent: number;
  // "9–11 am"
  peakWindow: string;
  // "Tuesday", or null when there is no clear best day
  bestWeekday: string | null;
};

export type StreakRecord = { days: number; start: number; end: number };
export type BestDay = { start: number; focusSec: number };

export type HabitsStats = {
  heatmap: Heatmap;
  hours: HourShares;
  insight: Insight | null;
  longestStreak: StreakRecord | null;
  bestDay: BestDay | null;
};

export type HabitsInput = {
  // The whole history (the records are about all time; the heatmap and hours look at the last 12 weeks).
  records: StatsRecord[];
  // Days with a completed focus, over the whole history.
  focusDays: string[];
  now: number;
};

// Level 0 is a day without focus; 1 to 4 are quarters of the busiest day in the window.
export const heatLevel = (focusSec: number, maxSec: number): HeatLevel => {
  if (focusSec < MinShowUpSec || maxSec <= 0) return 0;
  const share = focusSec / maxSec;
  return share <= 0.25 ? 1 : share <= 0.5 ? 2 : share <= 0.75 ? 3 : 4;
};

export const buildHeatmap = (perDay: Map<string, number>, now: number): Heatmap => {
  const today = startOfDay(now);
  const first = weekStart(now, -(HeatmapWeeks - 1));

  let maxSec = 0;
  for (let i = 0; i < HeatmapWeeks * 7; i++) maxSec = Math.max(maxSec, perDay.get(dayKey(addDays(first, i))) ?? 0);

  const weeks: HeatCell[][] = [];
  const monthMarks: Heatmap['monthMarks'] = [];
  let daysWithFocus = 0;
  let elapsedDays = 0;
  for (let w = 0; w < HeatmapWeeks; w++) {
    const column: HeatCell[] = [];
    const monday = addDays(first, w * 7);
    // A month is marked above the week that holds its first day.
    for (let d = 0; d < 7; d++) {
      const start = addDays(monday, d);
      if (new Date(start).getDate() === 1) monthMarks.push({ column: w, label: monthShort(start) });
      const key = dayKey(start);
      const focusSec = perDay.get(key) ?? 0;
      const future = start > today;
      if (!future) {
        elapsedDays++;
        if (focusSec >= MinShowUpSec) daysWithFocus++;
      }
      column.push({ key, start, level: future ? 0 : heatLevel(focusSec, maxSec), focusSec, future, today: start === today });
    }
    weeks.push(column);
  }
  // The oldest week names its month, unless the next month starts right away.
  if (!monthMarks.some(m => m.column < 3)) monthMarks.unshift({ column: 0, label: monthShort(first) });
  // None squeezed against the previous one.
  const marks: Heatmap['monthMarks'] = [];
  for (const mark of monthMarks) {
    const last = marks[marks.length - 1];
    if (last && mark.column - last.column < 3) continue;
    marks.push(mark);
  }
  return { weeks, monthMarks: marks, daysWithFocus, elapsedDays };
};

// Seconds of focus in each hour of the day (24 values), a session being shared between the hours it spans.
export const focusSecondsByHour = (records: StatsRecord[], from: number, to: number): number[] => {
  const perHour = new Array<number>(24).fill(0);
  for (const r of records) {
    if (r.type !== 'work' || r.actualSec <= 0 || r.startedAt < from || r.startedAt >= to) continue;
    const span = r.endedAt - r.startedAt;
    if (span <= 0) {
      perHour[new Date(r.startedAt).getHours()] += r.actualSec;
      continue;
    }
    let at = r.startedAt;
    while (at < r.endedAt) {
      const d = new Date(at);
      // Next full hour on the local clock, so daylight saving shifts stay right.
      const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime();
      const until = Math.min(r.endedAt, next);
      perHour[d.getHours()] += r.actualSec * ((until - at) / span);
      at = until;
    }
  }
  return perHour;
};

export const buildHours = (perHour: number[]): HourShares => {
  const total = perHour.reduce((a, b) => a + b, 0);
  const hours = Array.from({ length: LastHour - FirstHour + 1 }, (_, i) => FirstHour + i);
  if (total <= 0) return { shares: hours.map(() => 0), peakStartHour: null, peakShare: 0 };

  let peakStart = FirstHour;
  let peakSec = -1;
  for (let h = FirstHour; h < LastHour; h++) {
    const sec = perHour[h] + perHour[h + 1];
    if (sec > peakSec) {
      peakSec = sec;
      peakStart = h;
    }
  }
  return { shares: hours.map(h => perHour[h] / total), peakStartHour: peakStart, peakShare: peakSec / total };
};

const hour12 = (h: number) => (h % 12) || 12;
const meridiem = (h: number) => (h % 24 < 12 ? 'am' : 'pm');

// "9–11 am", "11 am–1 pm", "10 pm–12 am".
export const hourWindowLabel = (start: number): string => {
  const end = start + 2;
  if (meridiem(start) === meridiem(end) && end < 24) return `${hour12(start)}–${hour12(end)} ${meridiem(start)}`;
  return `${hour12(start)} ${meridiem(start)}–${hour12(end)} ${meridiem(end)}`;
};

const WeekdaysLong = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const daypart = (startHour: number): string => (startHour < 12 ? 'Mornings' : startHour < 17 ? 'Afternoons' : 'Evenings');

// The weekday with the most focus per occurrence in the window; null when no day stands out (no data).
const bestWeekday = (perDay: Map<string, number>, now: number): string | null => {
  const today = startOfDay(now);
  const first = weekStart(now, -(HeatmapWeeks - 1));
  const totals = new Array<number>(7).fill(0);
  const counts = new Array<number>(7).fill(0);
  for (let day = first; day <= today; day = addDays(day, 1)) {
    const weekday = new Date(day).getDay();
    totals[weekday] += perDay.get(dayKey(day)) ?? 0;
    counts[weekday]++;
  }
  let best = -1;
  let bestAvg = 0;
  for (let i = 0; i < 7; i++) {
    const avg = counts[i] > 0 ? totals[i] / counts[i] : 0;
    if (avg > bestAvg) {
      bestAvg = avg;
      best = i;
    }
  }
  if (best < 0) return null;
  return WeekdaysLong[best];
};

// Longest run of days with a completed focus; on a tie the most recent run.
export const longestStreak = (focusDays: string[]): StreakRecord | null => {
  const days = Array.from(new Set(focusDays)).sort();
  if (days.length === 0) return null;
  const parse = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).getTime();
  };
  let best: StreakRecord | null = null;
  let runStart = parse(days[0]);
  let runEnd = runStart;
  let length = 1;
  const close = () => {
    if (!best || length >= best.days) best = { days: length, start: runStart, end: runEnd };
  };
  for (let i = 1; i < days.length; i++) {
    const day = parse(days[i]);
    if (dayKey(addDays(runEnd, 1)) === days[i]) {
      runEnd = day;
      length++;
    } else {
      close();
      runStart = day;
      runEnd = day;
      length = 1;
    }
  }
  close();
  return best;
};

export const bestDay = (perDay: Map<string, number>): BestDay | null => {
  let best: BestDay | null = null;
  for (const [key, focusSec] of perDay) {
    if (focusSec < MinShowUpSec || (best && focusSec <= best.focusSec)) continue;
    const [y, m, d] = key.split('-').map(Number);
    best = { start: new Date(y, m - 1, d).getTime(), focusSec };
  }
  return best;
};

export const habitsStats = (input: HabitsInput): HabitsStats => {
  const { records, now } = input;
  const perDay = focusSecondsByDay(records);
  const windowStart = weekStart(now, -(HeatmapWeeks - 1));
  const hours = buildHours(focusSecondsByHour(records, windowStart, addDays(startOfDay(now), 1)));

  // The insight waits for two weeks of history.
  const firstFocus = records.reduce((min, r) => (r.type === 'work' && r.actualSec > 0 ? Math.min(min, r.startedAt) : min), Infinity);
  let historyDays = 0;
  if (Number.isFinite(firstFocus)) {
    for (let day = startOfDay(firstFocus); day <= startOfDay(now); day = addDays(day, 1)) historyDays++;
  }
  const enoughHistory = historyDays >= InsightMinDays;
  const insight: Insight | null =
    enoughHistory && hours.peakStartHour !== null
      ? {
          daypart: daypart(hours.peakStartHour),
          peakPercent: Math.round(hours.peakShare * 100),
          peakWindow: hourWindowLabel(hours.peakStartHour),
          bestWeekday: bestWeekday(perDay, now),
        }
      : null;

  return {
    heatmap: buildHeatmap(perDay, now),
    hours,
    insight,
    longestStreak: longestStreak(input.focusDays),
    bestDay: bestDay(perDay),
  };
};

// "Sep 28 – Oct 9", "Sep 28 – 30", "Sep 28"
export const dateRangeLabel = (start: number, end: number): string => {
  const a = new Date(start);
  const b = new Date(end);
  const from = `${monthShort(start)} ${a.getDate()}`;
  if (start === end) return from;
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${from} – ${b.getDate()}` : `${from} – ${monthShort(end)} ${b.getDate()}`;
};

// "Tue, Oct 14"
export const dayLabel = (ms: number): string => `${weekdayName(ms)}, ${monthShort(ms)} ${new Date(ms).getDate()}`;
