// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions, getUpdateStatus, parseVersionFile, versionFileUrl } from '../appVersion.ts';

const file = {
  latestVersion: '1.5.0',
  minVersion: '1.3.0',
  apkUrl: 'https://example.com/catadoro.apk',
  sizeMb: 28,
  notes: ['Weekly stats', 'New sounds'],
  publishedAt: '2026-11-22',
};

test('compares versions part by part, not as text', () => {
  assert.equal(compareVersions('1.4.0', '1.10.0'), -1);
  assert.equal(compareVersions('2.0.0', '1.99.99'), 1);
  assert.equal(compareVersions('v1.4.0', '1.4.0'), 0);
  assert.throws(() => compareVersions('1.4', '1.4.0'));
});

test('status: required below the minimum, available below the latest, else up to date', () => {
  assert.equal(getUpdateStatus('1.2.9', file), 'required');
  assert.equal(getUpdateStatus('1.3.0', file), 'available');
  assert.equal(getUpdateStatus('1.4.9', file), 'available');
  assert.equal(getUpdateStatus('1.5.0', file), 'upToDate');
  assert.equal(getUpdateStatus('1.6.0', file), 'upToDate');
});

test('version file: accepts a complete file and trims extras', () => {
  const parsed = parseVersionFile({ ...file, notes: ['a', 2, 'b', 'c', 'd', 'e', 'f'], extra: true });
  assert.deepEqual(parsed.notes, ['a', 'b', 'c', 'd', 'e']);
  assert.equal(parsed.apkUrl, file.apkUrl);
  assert.equal(parseVersionFile({ ...file, sizeMb: 'big' }).sizeMb, 0);
});

test('version file: rejects anything incomplete or unsafe', () => {
  assert.equal(parseVersionFile(null), null);
  assert.equal(parseVersionFile('text'), null);
  assert.equal(parseVersionFile({ ...file, latestVersion: 'soon' }), null);
  assert.equal(parseVersionFile({ ...file, apkUrl: 'http://example.com/a.apk' }), null);
  assert.equal(parseVersionFile({ ...file, minVersion: '2.0.0' }), null);
});

test('one version file per channel', () => {
  assert.match(versionFileUrl('uat'), /releases\/latest\/download\/version-uat\.json$/);
});
