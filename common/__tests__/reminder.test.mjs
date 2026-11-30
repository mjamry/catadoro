// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DaysAhead, clampReminderMin, reminderTimeLabel, reminderTimes } from '../reminder.ts';
import { sanitizeSettings } from '../settings.ts';

const at = (day, hour, minute = 0) => new Date(2026, 10, day, hour, minute).getTime();

test('reminders for the days ahead at the chosen time', () => {
  const times = reminderTimes(at(30, 7), 8 * 60, false);
  assert.equal(times.length, DaysAhead);
  assert.equal(times[0], at(30, 8));
  assert.equal(times[1], new Date(2026, 11, 1, 8, 0).getTime());
});

test('no reminder today once a focus is done, or when the time has passed', () => {
  assert.equal(reminderTimes(at(30, 7), 8 * 60, true)[0], new Date(2026, 11, 1, 8, 0).getTime());
  assert.equal(reminderTimes(at(30, 9), 8 * 60, false)[0], new Date(2026, 11, 1, 8, 0).getTime());
  assert.equal(reminderTimes(at(30, 9), 8 * 60, false).length, DaysAhead - 1);
});

test('the time stays on the 15-minute grid within the day', () => {
  assert.equal(clampReminderMin(487), 480);
  assert.equal(clampReminderMin(490), 495);
  assert.equal(clampReminderMin(-30), 0);
  assert.equal(clampReminderMin(5000), 1425);
  assert.equal(clampReminderMin('x'), 480);
  assert.equal(reminderTimeLabel(480), '8:00');
  assert.equal(reminderTimeLabel(1065), '17:45');
});

test('the setting defaults to 8:00 and is cleaned on load', () => {
  assert.equal(sanitizeSettings({}).reminderMin, 480);
  assert.equal(sanitizeSettings({ reminderMin: 1062 }).reminderMin, 1065);
});
