// Run with: yarn test   (node --experimental-strip-types --test)
// Dates are local; the zone is pinned to one with daylight saving so the DST cases mean something.
process.env.TZ = 'Europe/Warsaw';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, currentStreak, dayKey, dayKeysOf, deltaPercent, focusSecondsByDay, startOfDay, weekLabel, weekStart, weekStats } from '../stats.ts';

const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const rec = (type, startedAt, minutes, outcome, actualSec) => ({
  type,
  startedAt,
  endedAt: startedAt + minutes * 60 * 1000,
  actualSec: actualSec ?? (outcome === 'completed' ? minutes * 60 : 0),
  outcome,
});

test('delta against the previous period', () => {
  assert.equal(deltaPercent(1180, 1000), 18);
  assert.equal(deltaPercent(500, 1000), -50);
  assert.equal(deltaPercent(1000, 1000), 0);
  assert.equal(deltaPercent(500, 0), null);
});

test('the week starts on Monday at 00:00', () => {
  const monday = at(2026, 11, 9);
  assert.equal(weekStart(at(2026, 11, 11, 12)), monday);
  assert.equal(weekStart(at(2026, 11, 15, 23, 59)), monday);
  assert.equal(weekStart(monday), monday);
  assert.equal(weekStart(at(2026, 11, 11, 12), -1), at(2026, 11, 2));
  assert.equal(weekStart(at(2026, 11, 11, 12), 1), at(2026, 11, 16));
});

test('week labels', () => {
  const now = at(2026, 11, 11);
  assert.equal(weekLabel(at(2026, 11, 2), now), 'Nov 2 – 8');
  assert.equal(weekLabel(at(2026, 10, 26), now), 'Oct 26 – Nov 1');
  assert.equal(weekLabel(at(2026, 12, 28), now), 'Dec 28 – Jan 3, 2027');
});

test('weeks around the daylight saving change still start on Monday and hold seven days', () => {
  // Europe/Warsaw: clocks go back on Sunday 2026-10-25 (25 hour day) and forward on 2026-03-29 (23 hour day).
  const autumn = weekStart(at(2026, 10, 25, 12));
  assert.equal(autumn, at(2026, 10, 19));
  assert.equal(addDays(autumn, 7), at(2026, 10, 26));
  assert.equal(weekStart(at(2026, 10, 26, 0, 30)), at(2026, 10, 26));
  assert.equal(weekStart(at(2026, 3, 29, 12)), at(2026, 3, 23));

  const stats = weekStats({
    records: [rec('work', at(2026, 10, 25, 23, 0), 25, 'completed')],
    focusDays: [],
    weekStart: autumn,
    now: at(2026, 10, 27, 9),
    goalSec: null,
  });
  assert.equal(stats.days.length, 7);
  assert.deepEqual(stats.days.map(d => d.key), ['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25']);
  // 23:00 on the long Sunday is still Sunday, not Monday.
  assert.equal(stats.days[6].focusSec, 1500);
  assert.equal(stats.focusSec, 1500);
  assert.equal(stats.isCurrent, false);
});

test('a session over midnight is split between the two days', () => {
  const r = rec('work', at(2026, 11, 9, 23, 50), 30, 'completed');
  const perDay = focusSecondsByDay([r]);
  assert.equal(perDay.get('2026-11-09'), 600);
  assert.equal(perDay.get('2026-11-10'), 1200);
});

test('a session over midnight on a Sunday is shared between two weeks', () => {
  const now = at(2026, 11, 13, 12);
  const records = [rec('work', at(2026, 11, 8, 23, 45), 30, 'completed')];
  const thisWeek = weekStats({ records, focusDays: [], weekStart: at(2026, 11, 9), now, goalSec: null });
  const lastWeek = weekStats({ records, focusDays: [], weekStart: at(2026, 11, 2), now, goalSec: null });
  assert.equal(thisWeek.focusSec, 900);
  assert.equal(lastWeek.focusSec, 900);
  // Counted as a session of the day it started.
  assert.equal(thisWeek.sessionsCompleted, 0);
  assert.equal(lastWeek.sessionsCompleted, 1);
});

test('week totals, delta, sessions and breaks', () => {
  const now = at(2026, 11, 13, 12); // Friday
  const records = [
    // last week: 50 minutes
    rec('work', at(2026, 11, 3, 10), 25, 'completed'),
    rec('work', at(2026, 11, 3, 11), 25, 'completed'),
    // this week
    rec('work', at(2026, 11, 9, 9), 25, 'completed'),
    rec('work', at(2026, 11, 9, 10), 25, 'reset', 600),
    rec('work', at(2026, 11, 10, 9), 25, 'completed'),
    rec('work', at(2026, 11, 11, 9), 25, 'skipped', 0), // never started
    rec('shortBreak', at(2026, 11, 9, 9, 25), 5, 'completed'),
    rec('shortBreak', at(2026, 11, 10, 9, 25), 5, 'skipped', 0),
    rec('longBreak', at(2026, 11, 10, 10), 15, 'completed'),
  ];
  const stats = weekStats({ records, focusDays: [], weekStart: at(2026, 11, 9), now, goalSec: null });
  assert.equal(stats.focusSec, 1500 + 600 + 1500);
  assert.equal(stats.previousFocusSec, 3000);
  assert.equal(stats.deltaPercent, 20);
  assert.equal(stats.sessionsStarted, 3);
  assert.equal(stats.sessionsCompleted, 2);
  assert.equal(stats.completedPercent, 67);
  assert.equal(stats.breaksOffered, 3);
  assert.equal(stats.breaksTaken, 2);
  assert.equal(stats.isCurrent, true);
  // Friday: five days have begun, so the average is over five, not seven.
  assert.equal(stats.elapsedDays, 5);
  assert.equal(stats.avgFocusSecPerDay, 3600 / 5);
  assert.equal(stats.isEmpty, false);
  assert.equal(stats.days[0].sessionsStarted, 2);
  assert.equal(stats.days[0].sessionsCompleted, 1);
});

test('a finished week is averaged over seven days', () => {
  const records = [rec('work', at(2026, 11, 3, 10), 25, 'completed')];
  const stats = weekStats({ records, focusDays: [], weekStart: at(2026, 11, 2), now: at(2026, 11, 13), goalSec: null });
  assert.equal(stats.elapsedDays, 7);
  assert.equal(stats.isCurrent, false);
  assert.equal(stats.avgFocusSecPerDay, 1500 / 7);
});

test('goal: days that reached it, only among days that have begun', () => {
  const now = at(2026, 11, 11, 12); // Wednesday
  const records = [
    rec('work', at(2026, 11, 9, 9), 60, 'completed'),
    rec('work', at(2026, 11, 10, 9), 20, 'completed'),
  ];
  const stats = weekStats({ records, focusDays: [], weekStart: at(2026, 11, 9), now, goalSec: 1800 });
  assert.deepEqual(stats.days.map(d => d.goalMet), [true, false, false, false, false, false, false]);
  assert.equal(stats.goalMetDays, 1);
  // Without a goal nothing is "under goal" and nothing is counted as met.
  const noGoal = weekStats({ records, focusDays: [], weekStart: at(2026, 11, 9), now, goalSec: null });
  assert.ok(noGoal.days.every(d => d.goalMet));
  assert.equal(noGoal.goalMetDays, 0);
});

test('an empty week and no previous week to compare with', () => {
  const stats = weekStats({ records: [], focusDays: [], weekStart: at(2026, 11, 9), now: at(2026, 11, 11), goalSec: null });
  assert.equal(stats.isEmpty, true);
  assert.equal(stats.focusSec, 0);
  assert.equal(stats.deltaPercent, null);
  assert.equal(stats.completedPercent, null);
});

test('streak: consecutive days, today without a session does not break it', () => {
  const now = at(2026, 11, 13, 12);
  const days = (...d) => d.map(n => dayKey(at(2026, 11, n)));
  assert.equal(currentStreak(days(10, 11, 12), now), 3);
  assert.equal(currentStreak(days(10, 11, 12, 13), now), 4);
  assert.equal(currentStreak(days(8, 9, 11, 12), now), 2);
  // Nothing yesterday or today: the streak is over.
  assert.equal(currentStreak(days(8, 9, 10), now), 0);
  assert.equal(currentStreak([], now), 0);
});

test('streak runs across the daylight saving change', () => {
  const days = [23, 24, 25, 26, 27].map(d => dayKey(at(2026, 10, d, 9)));
  assert.equal(currentStreak(days, at(2026, 10, 27, 20)), 5);
});

test('day keys come from local start times, once per day', () => {
  const keys = dayKeysOf([at(2026, 11, 9, 8), at(2026, 11, 9, 20), at(2026, 11, 10, 0, 5)]);
  assert.deepEqual(keys.sort(), ['2026-11-09', '2026-11-10']);
  assert.equal(startOfDay(at(2026, 11, 9, 15, 30)), at(2026, 11, 9));
});
