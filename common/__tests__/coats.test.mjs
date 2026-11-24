// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CoatIds, DefaultSettings, sanitizeSettings } from '../settings.ts';
import { coatById, coats, isDarkCoat, needsFaceHalo } from '../../components/mascot/coats.ts';
import { earsPath, headPath, tabbyPath } from '../../components/mascot/mascotPaths.ts';

test('the settings list of coats is the classic cat plus every coat of the catalogue', () => {
  assert.deepEqual([...CoatIds], ['classic', ...coats.map(c => c.id)]);
  assert.equal(new Set(CoatIds).size, CoatIds.length);
});

test('every coat has colours and shapes that can be drawn', () => {
  const hex = /^#[0-9A-Fa-f]{6}$/;
  for (const c of coats) {
    assert.ok(c.label.length > 0, c.id);
    assert.match(c.base, hex, c.id);
    assert.match(c.ears, hex, c.id);
    for (const p of c.patterns) {
      assert.match(p.color, hex, c.id);
      assert.ok(p.d.startsWith('M') && p.d.trim().endsWith('Z'), `${c.id} pattern path`);
    }
  }
});

test('the first tabby coat has the classic stripes', () => {
  const norm = x => x.replace(/s+/g, ' ').trim();
  assert.equal(norm(coatById('cream_tabby').patterns[0].d), norm(tabbyPath));
});

test('coats are drawn on the mascot head and ears (checked against the local catalogue file when present)', t => {
  const file = new URL('../../.dev/ux-proposal/faces/svg/furs/furs.json', import.meta.url);
  // .dev is local and not in git: skip where it is missing.
  if (!existsSync(file)) return t.skip('catalogue file not present');
  const norm = x => x.replace(/s+/g, ' ').trim();
  const furs = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(norm(furs.head), norm(headPath));
  assert.equal(norm(furs.ears), norm(earsPath));
});

test('only the black, tuxedo and tortoiseshell coats are dark enough to need a halo', () => {
  assert.deepEqual(coats.filter(isDarkCoat).map(c => c.id), ['black', 'tuxedo', 'tortoiseshell']);
});

test('coat setting: classic by default, unknown values fall back, older settings get classic', () => {
  assert.equal(DefaultSettings.coat, 'classic');
  assert.equal(sanitizeSettings({ coat: 'calico' }).coat, 'calico');
  assert.equal(sanitizeSettings({ coat: 'rainbow' }).coat, 'classic');
  assert.equal(sanitizeSettings({ work: 30 }).coat, 'classic');
});

test('every coat with dark fur or a dark patch gets the face halo, the others do not (#127)', () => {
  assert.deepEqual(
    coats.filter(needsFaceHalo).map(c => c.id),
    ['brown_tabby', 'black', 'tuxedo', 'calico', 'tortoiseshell', 'siamese', 'mask_mantle'],
  );
  // the dark coats are a subset, and a calico (white base, black patch) is not dark but still needs it
  assert.ok(coats.filter(isDarkCoat).every(needsFaceHalo));
  assert.equal(isDarkCoat(coatById('calico')), false);
  assert.equal(needsFaceHalo(coatById('calico')), true);
  assert.equal(needsFaceHalo(coatById('white')), false);
});
