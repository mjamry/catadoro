// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatNameMax, DefaultSettings, alertChannelId, customChannelBase, clampSetting, colorSchemeOverride, migrateLegacy, sanitizeSettings, soundName } from '../settings.ts';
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

test('vibrate is on by default; the alert channel follows sound and vibrate', () => {
  assert.equal(DefaultSettings.vibrate, true);
  assert.equal(sanitizeSettings({ vibrate: false }).vibrate, false);
  assert.equal(sanitizeSettings({}).vibrate, true);
  assert.equal(alertChannelId('catadoro_notification_2', true), 'catadoro_notification_2');
  assert.equal(alertChannelId('catadoro_notification_2', false), 'catadoro_notification_2_novibrate');
});

test('sounds are shown as Sound 1 … Sound 7', () => {
  assert.equal(soundName('catadoro_notification_1'), 'Sound 1');
  assert.equal(soundName('catadoro_notification_7'), 'Sound 7');
});

test('auto-start is off by default', () => {
  assert.equal(DefaultSettings.autoStart, false);
  assert.equal(sanitizeSettings({ autoStart: true }).autoStart, true);
});

test('daily goal: 2 hours by default, 15 to 600 minutes, older stored settings get the default', () => {
  assert.equal(DefaultSettings.dailyGoalMin, 120);
  assert.equal(clampSetting('dailyGoalMin', 5), 15);
  assert.equal(clampSetting('dailyGoalMin', 9999), 600);
  assert.equal(clampSetting('dailyGoalMin', 'lots'), 120);
  // Settings saved by a version before the goal existed.
  assert.equal(sanitizeSettings({ work: 30, autoStart: true }).dailyGoalMin, 120);
  assert.equal(sanitizeSettings({ dailyGoalMin: 90 }).dailyGoalMin, 90);
  // Nothing was stored under the legacy key, so the migration yields the default.
  assert.equal(migrateLegacy({ work: '10' }).dailyGoalMin, 120);
});

test('theme: Light by default, three choices, junk falls back to Light, maps to the phone colour scheme', () => {
  assert.equal(DefaultSettings.theme, 'light');
  assert.equal(sanitizeSettings({ theme: 'night' }).theme, 'night');
  assert.equal(sanitizeSettings({ theme: 'system' }).theme, 'system');
  assert.equal(sanitizeSettings({ theme: 'neon' }).theme, 'light');
  // Settings saved before the theme existed.
  assert.equal(sanitizeSettings({ work: 30 }).theme, 'light');
  assert.equal(colorSchemeOverride('light'), 'light');
  assert.equal(colorSchemeOverride('night'), 'dark');
  assert.equal(colorSchemeOverride('system'), 'auto');
});

test('daily reminder is off unless switched on, also from old string values (#58)', () => {
  assert.equal(sanitizeSettings({}).dailyReminder, false);
  assert.equal(sanitizeSettings({ dailyReminder: true }).dailyReminder, true);
  assert.equal(sanitizeSettings({ dailyReminder: 'true' }).dailyReminder, true);
  assert.equal(sanitizeSettings({ dailyReminder: 'yes' }).dailyReminder, false);
});

test('phone sounds (#140): default, silent and a picked sound are kept', () => {
  assert.equal(sanitizeSettings({ notificationChannelId: 'phone_default' }).notificationChannelId, 'phone_default');
  assert.equal(sanitizeSettings({ notificationChannelId: 'silent' }).notificationChannelId, 'silent');
  const s = sanitizeSettings({ notificationChannelId: 'phone_custom', customSoundUri: 'content://media/internal/audio/media/42', customSoundTitle: 'Chime' });
  assert.equal(s.notificationChannelId, 'phone_custom');
  assert.equal(s.customSoundUri, 'content://media/internal/audio/media/42');
  assert.equal(s.customSoundTitle, 'Chime');
});

test('a picked phone sound without its URI falls back to the phone default', () => {
  const s = sanitizeSettings({ notificationChannelId: 'phone_custom', customSoundTitle: 'Chime' });
  assert.equal(s.notificationChannelId, 'phone_default');
  assert.equal(s.customSoundTitle, '');
  assert.equal(sanitizeSettings({}).customSoundUri, '');
});

test('every alert sound has its own channel pair', () => {
  assert.equal(alertChannelId('phone_default', true), 'catadoro_phone_default');
  assert.equal(alertChannelId('phone_default', false), 'catadoro_phone_default_novibrate');
  assert.equal(alertChannelId('silent', false), 'catadoro_silent_novibrate');
  const a = alertChannelId('phone_custom', true, 'content://media/internal/audio/media/42');
  const b = alertChannelId('phone_custom', true, 'content://media/internal/audio/media/43');
  assert.match(a, /^catadoro_custom_[0-9a-z]+$/);
  assert.notEqual(a, b);
  assert.equal(a, customChannelBase('content://media/internal/audio/media/42'));
  assert.equal(alertChannelId('phone_custom', false, 'content://media/internal/audio/media/42'), `${a}_novibrate`);
  // No URI: the phone's default sound.
  assert.equal(alertChannelId('phone_custom', true, ''), 'catadoro_phone_default');
});
