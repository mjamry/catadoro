// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changedSettings, isPhase, progressBucket, settingValue } from '../analyticsEvents.ts';

test('progress is sent in quarters only', () => {
  assert.equal(progressBucket(0), 0);
  assert.equal(progressBucket(0.24), 0);
  assert.equal(progressBucket(0.62), 50);
  assert.equal(progressBucket(0.99), 75);
  assert.equal(progressBucket(1), 100);
  assert.equal(progressBucket(-3), 0);
  assert.equal(progressBucket(NaN), 0);
});

test('the cat name is never sent, only whether one is set', () => {
  assert.equal(settingValue('catName', 'Mruczek'), 'set');
  assert.equal(settingValue('catName', '  '), 'empty');
  assert.equal(settingValue('work', 25), 25);
  assert.equal(settingValue('keepScreenOn', true), true);
  assert.equal(settingValue('sound', 'catadoro_notification_3'), 'catadoro_notification_3');
});

test('only changed settings become events', () => {
  const events = changedSettings(
    { work: 25, shortBreak: 5, catName: '' },
    { work: 30, shortBreak: 5, catName: 'Mruczek' },
  );
  assert.deepEqual(events, [
    { name: 'settings.changed', attributes: { key: 'work', value: 30 } },
    { name: 'settings.changed', attributes: { key: 'catName', value: 'set' } },
  ]);
  assert.deepEqual(changedSettings({ work: 25 }, { work: 25 }), []);
});

test('phases', () => {
  assert.equal(isPhase('work'), true);
  assert.equal(isPhase('longBreak'), true);
  assert.equal(isPhase('idle'), false);
  assert.equal(isPhase(undefined), false);
});
