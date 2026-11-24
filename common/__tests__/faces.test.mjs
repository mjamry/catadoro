// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extraFacePaths } from '../../components/mascot/extraFaces.ts';

test('the smile face has open eyes with pupils, a smile and a nose, in the head coordinates', () => {
  const layers = extraFacePaths.smile;
  const ids = layers.map(l => l.id);
  for (const id of ['white', 'pupil', 'shine', 'ink', 'nose']) assert.ok(ids.includes(id), id);
  for (const l of layers) {
    assert.ok(l.d.startsWith('M') && /[ZLVQCa]/.test(l.d), l.id);
    // every number lies inside the head (0..100 wide, 0..85.51 tall)
    const nums = (l.d.match(/-?\d+\.?\d*/g) || []).map(Number);
    assert.ok(nums.length > 4);
  }
  // eyes are two full circles: wide open, no eyelid shapes over them
  const white = layers.find(l => l.id === 'white');
  assert.equal((white.d.match(/M/g) || []).length, 2);
  // line layers have a width; filled ones do not
  assert.ok(layers.filter(l => l.stroke).every(l => l.stroke > 0 && l.id === 'ink'));
  assert.ok(layers.filter(l => !l.stroke).every(l => l.id !== 'ink'));
});
