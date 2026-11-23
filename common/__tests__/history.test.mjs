// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeRecord, extendRun, finishRun, isHistoryOutcome, startRun } from '../history.ts';
import { autoStartPlan } from '../cycle.ts';

const T0 = new Date(2026, 10, 23, 9, 0, 0).getTime();
const min = 60 * 1000;

test('a completed phase records the whole planned time', () => {
  const run = startRun('work', T0, 25 * 60, 1);
  const record = finishRun(run, 'completed', T0 + 25 * min);
  assert.deepEqual(record, {
    type: 'work', startedAt: T0, endedAt: T0 + 25 * min, plannedSec: 1500, actualSec: 1500,
    outcome: 'completed', extendedSec: 0, cycleIndex: 1,
  });
});

test('a skipped or reset phase records only the time that ran', () => {
  const run = startRun('work', T0, 25 * 60, 2);
  const skipped = finishRun(run, 'skipped', T0 + 12 * min, 13 * 60);
  assert.equal(skipped.actualSec, 12 * 60);
  assert.equal(skipped.outcome, 'skipped');
  const reset = finishRun(run, 'reset', T0 + 1 * min, 24 * 60);
  assert.equal(reset.actualSec, 60);
});

test('skipping a phase that never ran records no time', () => {
  const run = startRun('shortBreak', T0, 5 * 60, 1);
  assert.equal(finishRun(run, 'skipped', T0, 5 * 60).actualSec, 0);
});

test('+5 min adds to the total, also after the end', () => {
  const run = extendRun(startRun('work', T0, 25 * 60, 1), 5 * 60);
  const completed = finishRun(run, 'completed', T0 + 30 * min);
  assert.equal(completed.extendedSec, 300);
  assert.equal(completed.actualSec, 1800);
  assert.equal(completed.plannedSec, 1500);
  // Extending again keeps adding to the same run.
  assert.equal(finishRun(extendRun(run, 300), 'completed', T0 + 35 * min).actualSec, 2100);
});

test('stopping an extended phase counts the extra time too', () => {
  const run = extendRun(startRun('work', T0, 25 * 60, 1), 5 * 60);
  // 30 min total, 10 min left -> 20 min ran
  assert.equal(finishRun(run, 'skipped', T0 + 20 * min, 10 * 60).actualSec, 20 * 60);
});

test('remaining time outside the phase length is clamped', () => {
  const run = startRun('work', T0, 600, 1);
  assert.equal(finishRun(run, 'reset', T0, 9999).actualSec, 0);
  assert.equal(finishRun(run, 'reset', T0, -5).actualSec, 600);
});

test('outcome guard and the Debug line', () => {
  assert.ok(isHistoryOutcome('completed') && isHistoryOutcome('skipped') && isHistoryOutcome('reset'));
  assert.ok(!isHistoryOutcome('finished') && !isHistoryOutcome(undefined));
  const line = describeRecord(finishRun(extendRun(startRun('work', T0, 1500, 3), 300), 'completed', T0 + 30 * min));
  assert.equal(line, '23.11 09:00 · work #3 · completed · 30m/25m +5m');
});

test('auto-start catch-up returns the phases that ran while the app was away', () => {
  const cycle = { completedFocus: 1, sessionsPerCycle: 4, cycleDate: '2026-11-23' };
  const lengths = { work: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 };
  // Focus ended at 09:00; it is 09:32 now: a 5 min break ran 09:00–09:05, then focus 09:05–09:30, break #2 is running.
  const plan = autoStartPlan({ cycle, next: 'shortBreak', endedAt: T0, now: T0 + 32 * min, lengths });
  assert.ok(plan);
  assert.deepEqual(plan.completed, ['shortBreak', 'work']);
  assert.deepEqual(plan.completedRuns, [
    { phase: 'shortBreak', startedAt: T0, endedAt: T0 + 5 * min, cycleIndex: 1 },
    { phase: 'work', startedAt: T0 + 5 * min, endedAt: T0 + 30 * min, cycleIndex: 2 },
  ]);
  assert.equal(plan.phase, 'shortBreak');
  assert.equal(plan.phaseStartedAt, T0 + 30 * min);
  assert.equal(plan.cycleIndex, 2);
});

test('auto-start without catch-up has no extra runs and starts where the last phase ended', () => {
  const cycle = { completedFocus: 1, sessionsPerCycle: 4, cycleDate: '2026-11-23' };
  const lengths = { work: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 };
  const plan = autoStartPlan({ cycle, next: 'shortBreak', endedAt: T0, now: T0 + 1000, lengths });
  assert.ok(plan);
  assert.deepEqual(plan.completedRuns, []);
  assert.equal(plan.phaseStartedAt, T0);
  assert.equal(plan.cycleIndex, 1);
});
