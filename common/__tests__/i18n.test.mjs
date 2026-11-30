// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fill, pluralCategory, translate } from '../i18n/translate.ts';
import { en, pl } from '../i18n/dictionaries.ts';

test('Polish plural forms: 1 minuta, 2 minuty, 5 minut, 12 minut, 22 minuty', () => {
  const minutes = { one: '{count} minuta', few: '{count} minuty', many: '{count} minut', other: '{count} minuty' };
  assert.equal(translate(minutes, 'pl', { count: 1 }), '1 minuta');
  assert.equal(translate(minutes, 'pl', { count: 2 }), '2 minuty');
  assert.equal(translate(minutes, 'pl', { count: 5 }), '5 minut');
  assert.equal(translate(minutes, 'pl', { count: 12 }), '12 minut');
  assert.equal(translate(minutes, 'pl', { count: 22 }), '22 minuty');
  assert.equal(translate(minutes, 'pl', { count: 0 }), '0 minut');
  assert.equal(pluralCategory('pl', 1.5), 'other');
});

test('English plural forms', () => {
  const minutes = { one: '{count} minute', other: '{count} minutes' };
  assert.equal(translate(minutes, 'en', { count: 1 }), '1 minute');
  assert.equal(translate(minutes, 'en', { count: 0 }), '0 minutes');
  assert.equal(translate(minutes, 'en', { count: 7 }), '7 minutes');
});

test('placeholders are filled, unknown ones stay visible', () => {
  assert.equal(fill('{name} wants to play', { name: 'Mruczek' }), 'Mruczek wants to play');
  assert.equal(fill('{name} and {other}', { name: 'A' }), 'A and {other}');
  assert.equal(translate(undefined, 'en'), '');
});

const placeholders = entry => {
  const texts = typeof entry === 'string' ? [entry] : Object.values(entry);
  return [...new Set(texts.flatMap(text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1])))].sort();
};

test('Polish has every English key, with the same placeholders', () => {
  for (const key of Object.keys(en)) {
    assert.ok(key in pl, `missing in pl: ${key}`);
    assert.deepEqual(placeholders(pl[key]), placeholders(en[key]), `placeholders differ: ${key}`);
  }
  for (const key of Object.keys(pl)) assert.ok(key in en, `only in pl: ${key}`);
});

test('plural entries have every form their language needs', () => {
  for (const [key, entry] of Object.entries(en)) {
    if (typeof entry === 'string') continue;
    assert.ok(entry.one && entry.other, `en plural incomplete: ${key}`);
    const p = pl[key];
    assert.ok(typeof p === 'object' && p.one && p.few && p.many && p.other, `pl plural needs one/few/many/other: ${key}`);
  }
});

test('no empty texts', () => {
  for (const [lang, dict] of [['en', en], ['pl', pl]]) {
    for (const [key, entry] of Object.entries(dict)) {
      const texts = typeof entry === 'string' ? [entry] : Object.values(entry);
      texts.forEach(text => assert.ok(text.trim() !== '', `empty ${lang} text: ${key}`));
    }
  }
});

test('numbers use the language decimal mark (#138)', async () => {
  const { formatNumber } = await import('../i18n/translate.ts');
  assert.equal(formatNumber(42.5, 'pl'), '42,5');
  assert.equal(formatNumber(42.5, 'en'), '42.5');
  assert.equal(formatNumber(56, 'pl'), '56');
  assert.equal(formatNumber(56.04, 'en'), '56');
  assert.equal(formatNumber(12, 'pl', 1, true), '12,0');
  assert.equal(formatNumber(NaN, 'en'), '');
});
