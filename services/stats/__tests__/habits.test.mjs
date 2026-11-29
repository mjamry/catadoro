// Run with: yarn test   (node --experimental-strip-types --test)
process.env.TZ = 'Europe/Warsaw';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestDay, buildHeatmap, buildHours, dateRangeLabel, dayLabel, focusSecondsByHour, habitsStats, heatLevel, hourLabel, hourWindowLabel, longestStreak } from '../habits.ts';
import { dayKey, focusSecondsByDay } from '../stats.ts';

const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const rec = (startedAt, minutes, outcome = 'completed', type = 'work', actualSec) => ({
  type,
  startedAt,
  endedAt: startedAt + minutes * 60 * 1000,
  actualSec: actualSec ?? (outcome === 'completed' ? minutes * 60 : 0),
  outcome,
});

const NOW = at(2026, 11, 13, 12); // Friday

test('heat levels: nothing, then quarters of the busiest day', () => {
  assert.equal(heatLevel(0, 6000), 0);
  assert.equal(heatLevel(59, 6000), 0);
  assert.equal(heatLevel(60, 6000), 1);
  assert.equal(heatLevel(1500, 6000), 1);
  assert.equal(heatLevel(1501, 6000), 2);
  assert.equal(heatLevel(3000, 6000), 2);
  assert.equal(heatLevel(4500, 6000), 3);
  assert.equal(heatLevel(4501, 6000), 4);
  assert.equal(heatLevel(6000, 6000), 4);
  assert.equal(heatLevel(100, 0), 0);
});

test('heatmap: 12 weeks of 7 days from a Monday, future days marked, today found', () => {
  const records = [
    rec(at(2026, 11, 13, 9), 100), // today: the busiest day
    rec(at(2026, 11, 12, 9), 25),
    rec(at(2026, 8, 24, 9), 25), // the first day of the window
    rec(at(2026, 8, 23, 9), 25), // the day before: outside
  ];
  const map = focusSecondsByDay(records);
  const heat = buildHeatmap(map, NOW);
  assert.equal(heat.weeks.length, 12);
  assert.ok(heat.weeks.every(w => w.length === 7));
  assert.equal(heat.weeks[0][0].key, '2026-08-24');
  assert.equal(heat.weeks[11][0].key, '2026-11-09');
  // Monday to Sunday of this week: Sat and Sun have not begun.
  assert.deepEqual(heat.weeks[11].map(c => c.future), [false, false, false, false, false, true, true]);
  assert.equal(heat.weeks[11][4].today, true);
  assert.equal(heat.weeks[11].filter(c => c.today).length, 1);
  assert.equal(heat.weeks[11][4].level, 4);
  assert.equal(heat.weeks[11][3].level, 1);
  assert.equal(heat.weeks[11][5].level, 0);
  // 11 full weeks and Monday to Friday of this one.
  assert.equal(heat.elapsedDays, 11 * 7 + 5);
  assert.equal(heat.daysWithFocus, 3);
});

test('heatmap names the months where they start, not too close together', () => {
  const heat = buildHeatmap(new Map(), NOW);
  // Sep 1 is in week 2 of the window, Oct 1 in week 6, Nov 1 in week 10.
  assert.deepEqual(heat.monthMarks, [
    { column: 1, label: 'Sep' },
    { column: 5, label: 'Oct' },
    { column: 9, label: 'Nov' },
  ]);
});

test('the oldest month is named when no month starts in the first weeks', () => {
  const heat = buildHeatmap(new Map(), at(2026, 12, 22, 12));
  // The window starts on Oct 5 and Nov 1 is only in column 3: the first column names October.
  assert.deepEqual(heat.monthMarks.slice(0, 2), [{ column: 0, label: 'Oct' }, { column: 3, label: 'Nov' }]);
});

test('focus by hour: a session is shared between the hours it spans', () => {
  const records = [
    rec(at(2026, 11, 10, 9, 30), 30), // 9:30-10:00 -> hour 9
    rec(at(2026, 11, 10, 10, 45), 30), // 10:45-11:15 -> 15 min in hour 10, 15 in hour 11
  ];
  const perHour = focusSecondsByHour(records, at(2026, 11, 1), at(2026, 11, 14));
  assert.equal(Math.round(perHour[9]), 1800);
  assert.equal(Math.round(perHour[10]), 900);
  assert.equal(Math.round(perHour[11]), 900);
  assert.equal(perHour.reduce((a, b) => a + b, 0), 3600);
});

test('focus by hour: a partial session spreads only the time that ran, breaks are ignored', () => {
  const records = [
    rec(at(2026, 11, 10, 9, 30), 60, 'reset', 'work', 1800), // 9:30-10:30 on the clock, 30 minutes of focus
    rec(at(2026, 11, 10, 9, 0), 5, 'completed', 'shortBreak'),
  ];
  const perHour = focusSecondsByHour(records, at(2026, 11, 1), at(2026, 11, 14));
  assert.equal(Math.round(perHour[9]), 900);
  assert.equal(Math.round(perHour[10]), 900);
  assert.equal(perHour.reduce((a, b) => a + b, 0), 1800);
});

test('focus by hour keeps the total across the daylight saving change', () => {
  // 2026-10-25: 02:00-03:00 happens twice. Whatever the wall clock does, nothing is lost.
  const r = rec(at(2026, 10, 25, 1, 30), 90, 'completed', 'work', 5400);
  const perHour = focusSecondsByHour([r], at(2026, 10, 1), at(2026, 11, 1));
  assert.ok(Math.abs(perHour.reduce((a, b) => a + b, 0) - 5400) < 1e-6);
});

test('hours chart: busiest two-hour window and its share, night focus counts in the total', () => {
  const perHour = new Array(24).fill(0);
  perHour[9] = 1800;
  perHour[10] = 2400;
  perHour[11] = 600;
  perHour[0] = 600; // after midnight: not in the chart, still part of the total
  const hours = buildHours(perHour);
  assert.equal(hours.peakStartHour, 9);
  assert.equal(hours.shares.length, 18);
  assert.equal(hours.peakShare, 4200 / 5400);
  assert.equal(hours.shares[9 - 6], 1800 / 5400);
  assert.ok(hours.shares.reduce((a, b) => a + b, 0) < 1);
  assert.equal(buildHours(new Array(24).fill(0)).peakStartHour, null);
});

test('hour window labels', () => {
  assert.equal(hourWindowLabel(9), '9–11 am');
  assert.equal(hourWindowLabel(11), '11 am–1 pm');
  assert.equal(hourWindowLabel(12), '12–2 pm');
  assert.equal(hourWindowLabel(14), '2–4 pm');
  assert.equal(hourWindowLabel(22), '10 pm–12 am');
});

// A morning person: 50 minutes at 9:00 every day for 20 days, more on Tuesdays.
const morningPerson = (days) => {
  const records = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(2026, 10, 13 - i);
    const [y, m, d] = [day.getFullYear(), day.getMonth() + 1, day.getDate()];
    records.push(rec(at(y, m, d, 9), 50));
    if (day.getDay() === 2) records.push(rec(at(y, m, d, 10), 50));
  }
  return records;
};

test('insight: when you focus and your best weekday, after two weeks of data', () => {
  const records = morningPerson(20); // Oct 25 - Nov 13
  const focusDays = records.map(r => dayKey(r.startedAt));
  const stats = habitsStats({ records, focusDays, now: NOW });
  assert.ok(stats.insight);
  assert.equal(stats.insight.daypart, 'Mornings');
  assert.equal(stats.insight.bestWeekday, 'Tuesday');
  assert.equal(stats.insight.peakWindow, '9–11 am');
  assert.ok(stats.insight.peakPercent > 50 && stats.insight.peakPercent <= 100);
});

test('insight: not with less than two weeks of history', () => {
  const records = morningPerson(10);
  const stats = habitsStats({ records, focusDays: records.map(r => dayKey(r.startedAt)), now: NOW });
  assert.equal(stats.insight, null);
  // The charts still have data.
  assert.equal(stats.hours.peakStartHour, 9);
});

test('longest streak: the longest run, the latest on a tie, runs across the daylight saving change', () => {
  const keys = (...days) => days.map(d => dayKey(at(2026, 10, d, 9)));
  assert.equal(longestStreak([]), null);
  const one = longestStreak(keys(3));
  assert.deepEqual([one.days, one.start, one.end], [1, at(2026, 10, 3), at(2026, 10, 3)]);
  const run = longestStreak(keys(1, 2, 3, 5, 6, 7, 8, 9, 20));
  assert.deepEqual([run.days, run.start, run.end], [5, at(2026, 10, 5), at(2026, 10, 9)]);
  const tie = longestStreak(keys(1, 2, 3, 10, 11, 12));
  assert.deepEqual([tie.days, tie.start], [3, at(2026, 10, 10)]);
  // 23 to 27 October 2026 crosses the 25-hour day.
  assert.equal(longestStreak(keys(23, 24, 25, 26, 27)).days, 5);
  // Order and duplicates do not matter.
  assert.equal(longestStreak([...keys(3, 1, 2), ...keys(2)]).days, 3);
});

test('best day: the day with the most focus, short blips ignored', () => {
  const map = focusSecondsByDay([rec(at(2026, 10, 14, 9), 100), rec(at(2026, 10, 15, 9), 60), rec(at(2026, 10, 16, 9), 1, 'completed', 'work', 30)]);
  const best = bestDay(map);
  assert.equal(best.start, at(2026, 10, 14));
  assert.equal(best.focusSec, 6000);
  assert.equal(bestDay(new Map()), null);
  assert.equal(bestDay(focusSecondsByDay([rec(at(2026, 10, 16, 9), 1, 'completed', 'work', 30)])), null);
});

test('labels for dates', () => {
  assert.equal(dateRangeLabel(at(2026, 9, 28), at(2026, 10, 9)), 'Sep 28 – Oct 9');
  assert.equal(dateRangeLabel(at(2026, 9, 28), at(2026, 9, 30)), 'Sep 28 – 30');
  assert.equal(dateRangeLabel(at(2026, 9, 28), at(2026, 9, 28)), 'Sep 28');
  assert.equal(dayLabel(at(2026, 10, 14)), 'Wed, Oct 14');
});

test('no history: nothing to show', () => {
  const stats = habitsStats({ records: [], focusDays: [], now: NOW });
  assert.equal(stats.insight, null);
  assert.equal(stats.longestStreak, null);
  assert.equal(stats.bestDay, null);
  assert.equal(stats.hours.peakStartHour, null);
  assert.equal(stats.heatmap.daysWithFocus, 0);
});

test('Polish labels: dates, 24-hour windows and the insight', () => {
  assert.equal(dateRangeLabel(at(2026, 9, 28), at(2026, 10, 9), 'pl'), '28 wrz – 9 paź');
  assert.equal(dateRangeLabel(at(2026, 9, 28), at(2026, 9, 30), 'pl'), '28–30 wrz');
  assert.equal(dateRangeLabel(at(2026, 9, 28), at(2026, 9, 28), 'pl'), '28 wrz');
  assert.equal(dayLabel(at(2026, 10, 14), 'pl'), 'Śr, 14 paź');
  assert.equal(hourWindowLabel(9, 'pl'), '9:00–11:00');
  assert.equal(hourWindowLabel(22, 'pl'), '22:00–0:00');
  assert.equal(hourLabel(18, 'pl'), '18:00');
  assert.equal(hourLabel(18), '6pm');

  const records = morningPerson(20);
  const stats = habitsStats({ records, focusDays: records.map(r => dayKey(r.startedAt)), now: NOW, language: 'pl' });
  assert.equal(stats.insight.daypartId, 'morning');
  assert.equal(stats.insight.daypart, 'Poranki');
  assert.equal(stats.insight.bestWeekday, 'wtorek');
  assert.equal(stats.insight.peakWindow, '9:00–11:00');
  assert.ok(stats.heatmap.monthMarks.every(m => ['sie', 'wrz', 'paź', 'lis'].includes(m.label)));
});
