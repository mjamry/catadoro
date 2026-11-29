// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appLanguage, phoneLanguage } from '../i18n/language.ts';

test('the first phone language the app has wins', () => {
  assert.equal(phoneLanguage(['pl-PL', 'en-US']), 'pl');
  assert.equal(phoneLanguage(['de-DE', 'pl_PL', 'en']), 'pl');
  assert.equal(phoneLanguage(['en-GB', 'pl-PL']), 'en');
});

test('English when the phone has none of the app languages', () => {
  assert.equal(phoneLanguage(['de-DE', 'fr-FR']), 'en');
  assert.equal(phoneLanguage([]), 'en');
  assert.equal(phoneLanguage([null, undefined, '']), 'en');
});

test('a chosen language beats the phone language', () => {
  assert.equal(appLanguage('en', ['pl-PL']), 'en');
  assert.equal(appLanguage('pl', ['en-US']), 'pl');
  assert.equal(appLanguage('system', ['pl-PL']), 'pl');
  assert.equal(appLanguage(undefined, ['en-US']), 'en');
});
