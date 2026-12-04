// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CatFilesBase, MaxPatterns, checkCatFile, codeOfCoat, coatOrFallback, customCoatId, isCustomCoatId, parseCatInput,
} from '../customCat.ts';

const cat = (over = {}) => JSON.stringify({
  v: 1, name: 'Miso', fur: '#2B2624', ears: '#5E5652', eyes: '#9BC53D',
  patterns: [{ d: 'M10,10 L20,20 Z', color: '#FFFFFF' }], ...over,
});

test('a good cat file is accepted and cleaned', () => {
  const result = checkCatFile(cat({ name: '  Miso  ' }));
  assert.equal(result.ok, true);
  assert.equal(result.cat.name, 'Miso');
  assert.equal(result.cat.patterns.length, 1);
  assert.equal(checkCatFile(cat({ eyes: undefined })).ok, true);
});

test('bad files are rejected with a reason', () => {
  assert.deepEqual(checkCatFile('not json'), { ok: false, error: 'notJson' });
  assert.deepEqual(checkCatFile('[]'), { ok: false, error: 'notJson' });
  assert.deepEqual(checkCatFile(cat({ v: 2 })), { ok: false, error: 'newerVersion' });
  assert.deepEqual(checkCatFile(cat({ v: 0 })), { ok: false, error: 'badVersion' });
  assert.deepEqual(checkCatFile(cat({ name: '' })), { ok: false, error: 'badName' });
  assert.deepEqual(checkCatFile(cat({ name: 'x'.repeat(25) })), { ok: false, error: 'badName' });
  assert.deepEqual(checkCatFile(cat({ fur: 'red' })), { ok: false, error: 'badColour' });
  assert.deepEqual(checkCatFile(cat({ eyes: '#12345' })), { ok: false, error: 'badColour' });
  assert.deepEqual(checkCatFile(cat({ patterns: [{ d: 'M0,0 Z', color: 'blue' }] })), { ok: false, error: 'badColour' });
  assert.deepEqual(checkCatFile(cat({ patterns: [{ d: 'alert(1)', color: '#FFFFFF' }] })), { ok: false, error: 'badPath' });
  const many = Array.from({ length: MaxPatterns + 1 }, () => ({ d: 'M0,0 Z', color: '#FFFFFF' }));
  assert.deepEqual(checkCatFile(cat({ patterns: many })), { ok: false, error: 'tooManyPatterns' });
  assert.deepEqual(checkCatFile(cat({ patterns: [{ d: 'M' + '1,'.repeat(5000), color: '#FFFFFF' }] })), { ok: false, error: 'tooBig' });
});

test('the path check can be Skia (null path = rejected)', () => {
  assert.deepEqual(checkCatFile(cat(), () => false), { ok: false, error: 'badPath' });
});

test('a code, a link to the file or a ?cat= link is understood', () => {
  assert.deepEqual(parseCatInput(' miso-7k3q '), { code: 'MISO-7K3Q', url: `${CatFilesBase}MISO-7K3Q.json` });
  assert.deepEqual(parseCatInput('https://example.org/cats/MISO-7K3Q.json'), { code: 'MISO-7K3Q', url: 'https://example.org/cats/MISO-7K3Q.json' });
  assert.deepEqual(parseCatInput('https://mjamry.github.io/catadoro/?cat=miso-7k3q'), { code: 'MISO-7K3Q', url: `${CatFilesBase}MISO-7K3Q.json` });
  assert.equal(parseCatInput('http://example.org/MISO-7K3Q.json'), null);
  assert.equal(parseCatInput('MISO'), null);
  assert.equal(parseCatInput(''), null);
});

test('custom coat ids and the fallback to Classic', () => {
  assert.equal(customCoatId('MISO-7K3Q'), 'custom:MISO-7K3Q');
  assert.equal(isCustomCoatId('custom:MISO-7K3Q'), true);
  assert.equal(isCustomCoatId('custom:../x'), false);
  assert.equal(isCustomCoatId('black'), false);
  assert.equal(codeOfCoat('custom:MISO-7K3Q'), 'MISO-7K3Q');
  assert.equal(coatOrFallback('custom:MISO-7K3Q', ['MISO-7K3Q']), 'custom:MISO-7K3Q');
  assert.equal(coatOrFallback('custom:MISO-7K3Q', []), 'classic');
  assert.equal(coatOrFallback('black', []), 'black');
});
