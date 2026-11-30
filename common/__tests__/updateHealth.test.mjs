// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MaxReportsPerStart, describeEntry, newProblems } from '../updateHealth.ts';

const entry = (timestamp, level, code = 'UpdateFailedToLoad') => ({ timestamp, level, code, message: `m${timestamp}` });

test('only errors newer than the last report, oldest first', () => {
  const entries = [entry(30, 'error'), entry(10, 'error'), entry(20, 'info'), entry(40, 'fatal'), entry(5, 'error')];
  assert.deepEqual(newProblems(entries, 10).map(e => e.timestamp), [30, 40]);
  assert.deepEqual(newProblems(entries, 100), []);
});

test('a bad day is capped per start', () => {
  const many = Array.from({ length: 20 }, (_, i) => entry(i + 1, 'error'));
  const picked = newProblems(many, 0);
  assert.equal(picked.length, MaxReportsPerStart);
  assert.equal(picked[picked.length - 1].timestamp, 20);
});

test('debug line has time, level, code, short update id and message', () => {
  const line = describeEntry({ timestamp: Date.UTC(2026, 10, 29, 17, 24, 49), level: 'error', code: 'JSRuntimeError', updateId: '01a22856-89ff', message: 'boom' });
  assert.equal(line, '11-29 17:24:49 error JSRuntimeError · 01a22856: boom');
});
