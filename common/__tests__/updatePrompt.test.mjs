// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SnoozeMs, dismiss, shouldShowUpdateCard, shouldShowUpdateDot, shouldShowUpdatedToast } from '../updatePrompt.ts';

const now = 1_000_000_000;
const base = { status: 'available', latestVersion: '1.6.0', phase: 'idle', dismissal: null, now };

test('card: only for an available update, on idle or break screens', () => {
  assert.equal(shouldShowUpdateCard(base), true);
  assert.equal(shouldShowUpdateCard({ ...base, phase: 'shortBreak' }), true);
  assert.equal(shouldShowUpdateCard({ ...base, phase: undefined }), true);
  assert.equal(shouldShowUpdateCard({ ...base, phase: 'work' }), false);
  assert.equal(shouldShowUpdateCard({ ...base, status: 'upToDate' }), false);
  // A required update gets the full screen instead.
  assert.equal(shouldShowUpdateCard({ ...base, status: 'required' }), false);
});

test('card: ✕ hides it for 3 days, then it comes back once', () => {
  const first = dismiss(null, '1.6.0', now);
  assert.equal(first.count, 1);
  assert.equal(shouldShowUpdateCard({ ...base, dismissal: first, now: now + 1000 }), false);
  assert.equal(shouldShowUpdateCard({ ...base, dismissal: first, now: now + SnoozeMs + 1 }), true);
});

test('card: quiet for that version after the second ✕, back for a newer one', () => {
  const second = dismiss(dismiss(null, '1.6.0', now), '1.6.0', now + SnoozeMs + 1);
  assert.equal(second.count, 2);
  assert.equal(shouldShowUpdateCard({ ...base, dismissal: second, now: now + 100 * SnoozeMs }), false);
  assert.equal(shouldShowUpdateCard({ ...base, latestVersion: '1.7.0', dismissal: second }), true);
  assert.equal(dismiss(second, '1.7.0', now).count, 1);
});

test('dot: stays for available and required updates', () => {
  assert.equal(shouldShowUpdateDot('available'), true);
  assert.equal(shouldShowUpdateDot('required'), true);
  assert.equal(shouldShowUpdateDot('upToDate'), false);
  assert.equal(shouldShowUpdateDot('unknown'), false);
});

test('toast: once after an OTA update, never on first start or for the APK bundle', () => {
  assert.equal(shouldShowUpdatedToast('embedded', null), false);
  assert.equal(shouldShowUpdatedToast('abc', null), false);
  assert.equal(shouldShowUpdatedToast('embedded', 'embedded'), false);
  assert.equal(shouldShowUpdatedToast('abc', 'embedded'), true);
  assert.equal(shouldShowUpdatedToast('abc', 'abc'), false);
  assert.equal(shouldShowUpdatedToast('def', 'abc'), true);
});
