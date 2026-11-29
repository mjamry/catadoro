// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { axisLabel, chartScale, formatDuration, splitDuration } from '../format.ts';

test('durations are rounded to the minute and carry into hours', () => {
  assert.deepEqual(splitDuration(0), { hours: 0, minutes: 0 });
  assert.deepEqual(splitDuration(59 * 60 + 40), { hours: 1, minutes: 0 });
  assert.deepEqual(splitDuration(36000), { hours: 10, minutes: 0 });
  assert.equal(formatDuration(36000), '10h 00m');
  assert.equal(formatDuration(2 * 3600 + 50 * 60), '2h 50m');
  assert.equal(formatDuration(45 * 60), '45m');
  assert.equal(formatDuration(-5), '0m');
});

test('axis labels', () => {
  assert.equal(axisLabel(30), '30m');
  assert.equal(axisLabel(60), '1h');
  assert.equal(axisLabel(90), '1h 30m');
});

test('chart scale draws at most three lines and covers the data', () => {
  assert.deepEqual(chartScale(0), { step: 15, top: 15 });
  assert.deepEqual(chartScale(170), { step: 60, top: 180 });
  assert.deepEqual(chartScale(120), { step: 60, top: 120 });
  assert.deepEqual(chartScale(500), { step: 180, top: 540 });
  const { step, top } = chartScale(95);
  assert.ok(top >= 95 && top / step <= 3);
});

test('Polish durations and axis labels', () => {
  assert.equal(formatDuration(2 * 3600 + 50 * 60, 'pl'), '2 h 50 min');
  assert.equal(formatDuration(3600, 'pl'), '1 h 00 min');
  assert.equal(formatDuration(45 * 60, 'pl'), '45 min');
  assert.equal(axisLabel(30, 'pl'), '30 min');
  assert.equal(axisLabel(60, 'pl'), '1 h');
  assert.equal(axisLabel(90, 'pl'), '1 h 30');
});
