// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ExactAlarmQuestion, exactAlarmQuestion, exactAlarmRow, shouldAskForExactAlarm } from '../alarmPermission.ts';

test('the app asks once, and only when the permission is missing (#126)', () => {
  assert.equal(shouldAskForExactAlarm('denied', false), true);
  assert.equal(shouldAskForExactAlarm('denied', true), false, 'asked before');
  assert.equal(shouldAskForExactAlarm('granted', false), false);
  assert.equal(shouldAskForExactAlarm('unknown', false), false, 'a state it could not read is not nagged about');
});

test('the Settings row says what is on and offers the system screen only when it is off', () => {
  assert.deepEqual(
    [exactAlarmRow('granted').value, exactAlarmRow('granted').needsAction],
    ['On', false],
  );
  assert.deepEqual(
    [exactAlarmRow('denied').value, exactAlarmRow('denied').needsAction],
    ['Off', true],
  );
  assert.equal(exactAlarmRow('unknown').needsAction, false);
  assert.ok(exactAlarmRow('denied').subtitle.includes('Alarms & reminders'));
});

test('the question explains the system name the user will see', () => {
  assert.ok(ExactAlarmQuestion.message.includes('Alarms & reminders'));
  assert.ok(ExactAlarmQuestion.allow.length > 0 && ExactAlarmQuestion.later.length > 0);
});

test('the question and the row in Polish name the Polish system screen (#129)', () => {
  assert.deepEqual(exactAlarmQuestion(), ExactAlarmQuestion, 'English by default');
  const pl = exactAlarmQuestion('pl');
  assert.ok(pl.message.includes('Alarmy i przypomnienia'));
  assert.equal(pl.later, 'Nie teraz');
  assert.ok(exactAlarmRow('denied', 'pl').subtitle.includes('Alarmy i przypomnienia'));
  assert.equal(exactAlarmRow('granted', 'pl').needsAction, false);
  assert.equal(exactAlarmRow('denied', 'pl').needsAction, true);
  assert.equal(exactAlarmRow('granted').value, 'On');
});
