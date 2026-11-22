// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatNameMax, DefaultSettings, clampSetting, migrateLegacy, sanitizeSettings } from '../settings.ts';
import { CatNameMaxLength } from '../mood.ts';

test('defaults are the classic 25 / 5 / 15, long break after 4', () => {
  assert.equal(DefaultSettings.work, 25);
  assert.equal(DefaultSettings.shortBreak, 5);
  assert.equal(DefaultSettings.longBreak, 15);
  assert.equal(DefaultSettings.sessionsPerCycle, 4);
});

test('numbers are clamped to their ranges; junk falls back to the default', () => {
  assert.equal(clampSetting('work', 200), 90);
  assert.equal(clampSetting('work', 1), 5);
  assert.equal(clampSetting('shortBreak', '7'), 7);
  assert.equal(clampSetting('sessionsPerCycle', 'many'), 4);
  assert.equal(clampSetting('longBreak', 12.6), 13);
});

test('sanitize: empty storage gives the defaults', () => {
  assert.deepEqual(sanitizeSettings(null), DefaultSettings);
  assert.deepEqual(sanitizeSettings({}), DefaultSettings);
});

test('sanitize: unknown sound and odd types are fixed', () => {
  const s = sanitizeSettings({ notificationChannelId: 'loud_horn', keepScreenOn: 'yes', catName: 42 });
  assert.equal(s.notificationChannelId, 'catadoro_notification_1');
  assert.equal(s.keepScreenOn, false);
  assert.equal(s.catName, '');
});

test('migration keeps what users set and gives new defaults for what they never changed', () => {
  const s = migrateLegacy({
    work: '10',
    shortBreak: null,
    longBreak: '20',
    sessionsPerCycle: null,
    keepScreenOn: 'true',
    catName: '  Mruczek ',
    notificationChannelId: 'catadoro_notification_3',
  });
  assert.equal(s.work, 10);
  assert.equal(s.shortBreak, 5);
  assert.equal(s.longBreak, 20);
  assert.equal(s.sessionsPerCycle, 4);
  assert.equal(s.keepScreenOn, true);
  assert.equal(s.catName, 'Mruczek');
  assert.equal(s.notificationChannelId, 'catadoro_notification_3');
});

test('cat name limit matches the one used by the cat lines', () => {
  assert.equal(CatNameMax, CatNameMaxLength);
  assert.equal(sanitizeSettings({ catName: 'x'.repeat(50) }).catName.length, CatNameMax);
});
