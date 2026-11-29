// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliveredAt, gapBucket, gapSeconds, makerName } from '../timerReliability.ts';

const end = 1_000_000;

test('gaps fall into the agreed buckets', () => {
  assert.equal(gapBucket(end, end), 'onTime');
  assert.equal(gapBucket(end, end - 5_000), 'onTime');
  assert.equal(gapBucket(end, end + 10_000), 'onTime');
  assert.equal(gapBucket(end, end + 10_001), 'under1m');
  assert.equal(gapBucket(end, end + 59_999), 'under1m');
  assert.equal(gapBucket(end, end + 60_000), '1to5m');
  assert.equal(gapBucket(end, end + 300_000), '1to5m');
  assert.equal(gapBucket(end, end + 300_001), 'over5m');
  assert.equal(gapBucket(end, null), 'notFound');
  assert.equal(gapBucket(end, NaN), 'notFound');
});

test('gap seconds are rounded, never negative and capped at an hour', () => {
  assert.equal(gapSeconds(end, end + 1_400), 1);
  assert.equal(gapSeconds(end, end - 30_000), 0);
  assert.equal(gapSeconds(end, end + 5 * 3600_000), 3600);
});

test('the alert is found in the tray by its id', () => {
  const tray = [{ id: 'other', date: 5 }, { id: 'alert-1', date: end + 2_000 }];
  assert.equal(deliveredAt(tray, 'alert-1'), end + 2_000);
  assert.equal(deliveredAt(tray, 'alert-2'), null);
  assert.equal(deliveredAt(tray, ''), null);
  assert.equal(deliveredAt([{ id: 'x', date: 0 }], 'x'), null);
});

test('the maker is sent short and plain', () => {
  assert.equal(makerName('Samsung'), 'samsung');
  assert.equal(makerName(' Google Pixel '), 'google-pixel');
  assert.equal(makerName(undefined), 'unknown');
  assert.equal(makerName('   '), 'unknown');
  assert.equal(makerName('x'.repeat(40)).length, 24);
});
