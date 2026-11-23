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

const Months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const Weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// "Nov 2 – 8", "Oct 27 – Nov 2", with the year when it is not the current one.
export const weekLabel = (start: number, now: number): string => {
  const first = new Date(start);
  const last = new Date(addDays(start, 6));
  const from = `${Months[first.getMonth()]} ${first.getDate()}`;
  const to = first.getMonth() === last.getMonth() ? `${last.getDate()}` : `${Months[last.getMonth()]} ${last.getDate()}`;
  const year = last.getFullYear() !== new Date(now).getFullYear() ? `, ${last.getFullYear()}` : '';
  return `${from} – ${to}${year}`;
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

export type DayStat = {
  key: string;
  start: number;
  focusSec: number;
  sessionsStarted: number;
  sessionsCompleted: number;
  // Reached the daily goal (true when there is no goal).
  goalMet: boolean;
  // The day is today or earlier.
  elapsed: boolean;
};

export type WeekStats = {
  start: number;
  end: number;
  label: string;
  isCurrent: boolean;
  days: DayStat[];
  focusSec: number;
  previousFocusSec: number;
  deltaPercent: number | null;
  sessionsStarted: number;
  sessionsCompleted: number;
  completedPercent: number | null;
  breaksOffered: number;
  breaksTaken: number;
  // Average per day that has begun (a running week is not divided by days still to come).
  avgFocusSecPerDay: number;
  goalMetDays: number;
  elapsedDays: number;
  streakDays: number;
  // Nothing recorded in this week.
  isEmpty: boolean;
};

export type WeekInput = {
  // Every record that may touch the week or the one before it (it is fine to pass more).
  records: StatsRecord[];
  // Days with a completed focus, over the whole history (for the streak).
  focusDays: string[];
  weekStart: number;
  now: number;
  goalSec: number | null;
};

export const weekStats = (input: WeekInput): WeekStats => {
  const { records, weekStart: start, now, goalSec } = input;
  const end = addDays(start, 7);
  const today = startOfDay(now);
  const perDay = focusSecondsByDay(records);

  const days: DayStat[] = [];
  for (let i = 0; i < 7; i++) {
    const dayStart = addDays(start, i);
    const key = dayKey(dayStart);
    const focusSec = perDay.get(key) ?? 0;
    days.push({
      key,
      start: dayStart,
      focusSec,
      sessionsStarted: 0,
      sessionsCompleted: 0,
      goalMet: goalSec === null ? true : focusSec >= goalSec,
      elapsed: dayStart <= today,
    });
  }
  const byKey = new Map(days.map(d => [d.key, d]));

  let breaksOffered = 0;
  let breaksTaken = 0;
  for (const r of records) {
    if (r.startedAt < start || r.startedAt >= end) continue;
    if (r.type === 'work') {
      const day = byKey.get(dayKey(r.startedAt));
      if (!day) continue;
      if (r.outcome === 'completed') day.sessionsCompleted++;
      if (r.outcome === 'completed' || r.actualSec > 0) day.sessionsStarted++;
    } else {
      breaksOffered++;
      if (r.outcome === 'completed') breaksTaken++;
    }
  }

  const focusSec = days.reduce((sum, d) => sum + d.focusSec, 0);
  let previousFocusSec = 0;
  for (let i = 1; i <= 7; i++) previousFocusSec += perDay.get(dayKey(addDays(start, -i))) ?? 0;

  const sessionsStarted = days.reduce((sum, d) => sum + d.sessionsStarted, 0);
  const sessionsCompleted = days.reduce((sum, d) => sum + d.sessionsCompleted, 0);
  const elapsedDays = Math.max(1, days.filter(d => d.elapsed).length);
  const isCurrent = today >= start && today < end;

  return {
    start,
    end,
    label: weekLabel(start, now),
    isCurrent,
    days,
    focusSec,
    previousFocusSec,
    deltaPercent: deltaPercent(focusSec, previousFocusSec),
    sessionsStarted,
    sessionsCompleted,
    completedPercent: sessionsStarted > 0 ? Math.round((sessionsCompleted / sessionsStarted) * 100) : null,
    breaksOffered,
    breaksTaken,
    avgFocusSecPerDay: focusSec / elapsedDays,
    goalMetDays: goalSec === null ? 0 : days.filter(d => d.elapsed && d.goalMet).length,
    elapsedDays,
    streakDays: currentStreak(input.focusDays, now),
    isEmpty: focusSec === 0 && sessionsStarted === 0 && breaksOffered === 0,
  };
};

export const weekdayName = (ms: number): string => Weekdays[new Date(ms).getDay()];
export const dayLetter = (ms: number): string => DayLetters[new Date(ms).getDay()];
