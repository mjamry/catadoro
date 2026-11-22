// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoStartPlan, completePhase, dayKey, focusNumber, resetIfNewDay, skipPhase } from '../cycle.ts';

const start = { completedFocus: 0, sessionsPerCycle: 4, cycleDate: '2026-11-20' };

test('four focus sessions lead to a long break, then a new cycle', () => {
  let cycle = start;
  const phases = [];
  for (let i = 0; i < 4; i++) {
    const afterWork = completePhase(cycle, 'work');
    phases.push(afterWork.next);
    cycle = afterWork.cycle;
    if (afterWork.next === 'shortBreak') {
      const afterBreak = completePhase(cycle, 'shortBreak');
      assert.equal(afterBreak.next, 'work');
      cycle = afterBreak.cycle;
    }
  }
  assert.deepEqual(phases, ['shortBreak', 'shortBreak', 'shortBreak', 'longBreak']);
  assert.equal(cycle.completedFocus, 4);

  const afterLong = completePhase(cycle, 'longBreak');
  assert.equal(afterLong.next, 'work');
  assert.equal(afterLong.cycle.completedFocus, 0);
});

test('sessions per cycle comes from settings', () => {
  const two = { ...start, sessionsPerCycle: 2 };
  const first = completePhase(two, 'work');
  assert.equal(first.next, 'shortBreak');
  const second = completePhase(first.cycle, 'work');
  assert.equal(second.next, 'longBreak');
});

test('a new day starts the cycle at session 1', () => {
  const midCycle = { ...start, completedFocus: 3 };
  const sameDay = resetIfNewDay(midCycle, new Date(2026, 10, 20, 23, 59));
  assert.equal(sameDay.reset, false);
  assert.equal(sameDay.cycle.completedFocus, 3);

  const nextDay = resetIfNewDay(midCycle, new Date(2026, 10, 21, 0, 1));
  assert.equal(nextDay.reset, true);
  assert.equal(nextDay.cycle.completedFocus, 0);
  assert.equal(nextDay.cycle.cycleDate, '2026-11-21');
});

test('focus number shown in the session chip', () => {
  assert.equal(focusNumber(start, 'idle', 'work'), 1);
  assert.equal(focusNumber(start, 'work', 'shortBreak'), 1);
  const oneDone = { ...start, completedFocus: 1 };
  assert.equal(focusNumber(oneDone, 'shortBreak', 'work'), 1);
  assert.equal(focusNumber(oneDone, 'idle', 'shortBreak'), 1);
  assert.equal(focusNumber(oneDone, 'idle', 'work'), 2);
  const allDone = { ...start, completedFocus: 4 };
  assert.equal(focusNumber(allDone, 'longBreak', 'work'), 4);
});

test('day key uses the local calendar date', () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 8, 0)), '2026-01-05');
});

test('skip: a skipped focus does not count and leads to a short break', () => {
  const cycle = { completedFocus: 1, sessionsPerCycle: 4, cycleDate: '2026-11-22' };
  const r = skipPhase(cycle, 'work');
  assert.equal(r.cycle.completedFocus, 1);
  assert.equal(r.next, 'shortBreak');
});

test('skip: a skipped break goes to focus; a skipped long break closes the cycle', () => {
  const cycle = { completedFocus: 4, sessionsPerCycle: 4, cycleDate: '2026-11-22' };
  assert.equal(skipPhase({ ...cycle, completedFocus: 2 }, 'shortBreak').next, 'work');
  assert.equal(skipPhase({ ...cycle, completedFocus: 2 }, 'shortBreak').cycle.completedFocus, 2);
  const long = skipPhase(cycle, 'longBreak');
  assert.equal(long.next, 'work');
  assert.equal(long.cycle.completedFocus, 0);
});

const lengths = { work: 1500, shortBreak: 300, longBreak: 900 };
const noon = new Date(2026, 10, 22, 12, 0, 0).getTime();
const today = dayKey(new Date(noon));

test('auto-start: right after the end the next phase starts at full length', () => {
  const plan = autoStartPlan({ cycle: { completedFocus: 1, sessionsPerCycle: 4, cycleDate: today }, next: 'shortBreak', endedAt: noon, now: noon, lengths });
  assert.equal(plan.phase, 'shortBreak');
  assert.equal(plan.remainingSeconds, 300);
  assert.deepEqual(plan.completed, []);
});

test('auto-start: time spent in the background counts', () => {
  const plan = autoStartPlan({ cycle: { completedFocus: 1, sessionsPerCycle: 4, cycleDate: today }, next: 'shortBreak', endedAt: noon, now: noon + 120_000, lengths });
  assert.equal(plan.phase, 'shortBreak');
  assert.equal(plan.remainingSeconds, 180);
});

test('auto-start: phases that ended while away are completed, the cycle moves on', () => {
  // Break (5 min) and the next focus (25 min) both passed; 2 min into the following break.
  const plan = autoStartPlan({ cycle: { completedFocus: 1, sessionsPerCycle: 4, cycleDate: today }, next: 'shortBreak', endedAt: noon, now: noon + (300 + 1500 + 120) * 1000, lengths });
  assert.deepEqual(plan.completed, ['shortBreak', 'work']);
  assert.equal(plan.cycle.completedFocus, 2);
  assert.equal(plan.phase, 'shortBreak');
  assert.equal(plan.remainingSeconds, 180);
});

test('auto-start: after the long break a new cycle starts at session 1', () => {
  const plan = autoStartPlan({ cycle: { completedFocus: 4, sessionsPerCycle: 4, cycleDate: today }, next: 'longBreak', endedAt: noon, now: noon + 901_000, lengths });
  assert.deepEqual(plan.completed, ['longBreak']);
  assert.equal(plan.cycle.completedFocus, 0);
  assert.equal(plan.phase, 'work');
});

test('auto-start: waits after a long gap or on a new day', () => {
  const cycle = { completedFocus: 1, sessionsPerCycle: 4, cycleDate: today };
  assert.equal(autoStartPlan({ cycle, next: 'work', endedAt: noon, now: noon + 3 * 60 * 60 * 1000, lengths }), null);
  assert.equal(autoStartPlan({ cycle: { ...cycle, cycleDate: '2026-11-21' }, next: 'work', endedAt: noon, now: noon, lengths }), null);
});
