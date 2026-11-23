// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MaxSentLogs, MaxStoredLogs, breadcrumbOf, feedbackReady, formatLogLine, logsText, makeReferenceCode, redact, trimLogs, validEmail } from '../logs.ts';

const entry = (message, extra = {}) => ({ level: 'I', timestamp: '12:00:01', prefix: 'SM', message, ...extra });

test('the cat name and emails never leave the phone', () => {
  assert.equal(redact('Mochi says hi', ['Mochi']), '<name> says hi');
  assert.equal(redact('MOCHI and mochi', ['Mochi']), '<name> and <name>');
  assert.equal(redact('mail me at jan.kowalski@example.com please'), 'mail me at <email> please');
  // Names with characters that mean something in a pattern.
  assert.equal(redact('Mr. (Fluffy) [1]', ['Mr. (Fluffy) [1]']), '<name>');
  // Empty and one-letter names are ignored rather than blanking the log.
  assert.equal(redact('a cat', ['', ' ', 'a']), 'a cat');
});

test('a log line has time, level, source and message; extra data is cut and redacted', () => {
  assert.equal(formatLogLine(entry('Run: work')), '[12:00:01] [I] [SM] Run: work');
  assert.equal(formatLogLine(entry('x', { prefix: undefined })), '[12:00:01] [I] [-] x');
  const line = formatLogLine(entry('Timer end', { data: [{ body: 'Mochi, time to play!' }] }), ['Mochi']);
  assert.ok(line.includes('<name>') && !line.includes('Mochi'));
  const long = formatLogLine(entry('big', { data: ['x'.repeat(1000)] }));
  assert.ok(long.length < 400 && long.endsWith('…'));
  const circular = {};
  circular.self = circular;
  assert.ok(formatLogLine(entry('loop', { data: [circular] })).endsWith('[data not printable]'));
});

test('an upload keeps the latest lines, oldest first, after the header', () => {
  const entries = Array.from({ length: 400 }, (_, i) => entry(`line ${i}`));
  const lines = logsText(entries, [], ['Catadoro 1.5.8', 'Ref ABC123']).split('\n');
  assert.equal(lines.length, 2 + MaxSentLogs);
  assert.deepEqual(lines.slice(0, 2), ['Catadoro 1.5.8', 'Ref ABC123']);
  assert.ok(lines[2].endsWith('line 100') && lines[lines.length - 1].endsWith('line 399'));
});

test('the stored log is capped so it cannot grow for ever', () => {
  const many = Array.from({ length: MaxStoredLogs + 40 }, (_, i) => i);
  const trimmed = trimLogs(many);
  assert.equal(trimmed.length, MaxStoredLogs);
  assert.equal(trimmed[0], 40);
  assert.equal(trimLogs([1, 2, 3]).length, 3);
});

test('reference codes: six easy characters, no look-alikes', () => {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 200; i++) {
    const code = makeReferenceCode(random);
    assert.match(code, /^[A-HJKMNP-Z2-9]{6}$/);
  }
  assert.equal(makeReferenceCode(() => 0), 'AAAAAA');
  assert.equal(makeReferenceCode(() => 0.999999).length, 6);
  assert.notEqual(makeReferenceCode(), makeReferenceCode());
});

test('breadcrumbs carry level and redacted text', () => {
  assert.deepEqual(breadcrumbOf(entry('Run: work'), []), { category: 'log', level: 'info', message: '[SM] Run: work' });
  assert.equal(breadcrumbOf(entry('oops', { level: 'E' })).level, 'error');
  assert.equal(breadcrumbOf(entry('Mochi!'), ['Mochi']).message, '[SM] <name>!');
});

test('feedback needs a few words; the email is optional but must look like one', () => {
  assert.equal(feedbackReady(''), false);
  assert.equal(feedbackReady('  hi '), false);
  assert.equal(feedbackReady('The sound is too loud'), true);
  assert.equal(validEmail(''), true);
  assert.equal(validEmail('a@b.co'), true);
  assert.equal(validEmail('not an email'), false);
  assert.equal(validEmail('a@b'), false);
});
