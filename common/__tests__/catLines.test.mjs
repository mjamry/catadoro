// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LineMoods, catLines, lineAt, lineMoodOf, pickLineIndex, poolSize, recentToSkip, rememberLine } from '../catLines.ts';

const sizes = { napping: 5, content: 12, bored: 12, fedUp: 12, waiting: 7, playing: 12, playPaused: 5, satisfied: 7, pausedFocus: 5 };

test('every mood has a pool of the agreed size, the same in both languages', () => {
  for (const mood of LineMoods) {
    assert.equal(catLines.en[mood].length, sizes[mood], `en ${mood}`);
    assert.equal(catLines.pl[mood].length, sizes[mood], `pl ${mood}`);
  }
});

test('lines are unique within a pool and short enough for two lines', () => {
  for (const language of ['en', 'pl']) {
    for (const mood of LineMoods) {
      const pool = catLines[language][mood];
      assert.equal(new Set(pool).size, pool.length, `duplicate in ${language} ${mood}`);
      pool.forEach(line => assert.ok(line.length > 0 && line.length <= 50, `too long: ${line}`));
    }
  }
});

test('a pick never repeats the last lines of that mood', () => {
  for (const mood of LineMoods) {
    const size = poolSize(mood);
    let recent = [];
    for (let round = 0; round < 200; round++) {
      const index = pickLineIndex(size, recent);
      assert.ok(!recent.slice(-recentToSkip(size)).includes(index), `${mood} repeated ${index}`);
      assert.ok(index >= 0 && index < size);
      recent = rememberLine(recent, index, size);
    }
  }
});

test('the skip window: 3 for big pools, 2 for small ones', () => {
  assert.equal(recentToSkip(12), 3);
  assert.equal(recentToSkip(7), 2);
  assert.equal(recentToSkip(5), 2);
  assert.deepEqual(rememberLine([1, 2, 3], 4, 12), [2, 3, 4]);
  assert.deepEqual(rememberLine([1, 2], 1, 5), [2, 1]);
});

test('the pick is random over what is left', () => {
  assert.equal(pickLineIndex(5, [0, 1], () => 0), 2);
  assert.equal(pickLineIndex(5, [0, 1], () => 0.999), 4);
  assert.equal(pickLineIndex(1, [0]), 0);
});

test('a paused focus has its own pool; the index wraps safely', () => {
  const focus = { phase: 'work', nextPhase: 'shortBreak', isPaused: true, progress: 0.5, completedFocus: 0 };
  assert.equal(lineMoodOf(focus, 'bored'), 'pausedFocus');
  assert.equal(lineMoodOf({ ...focus, isPaused: false }, 'bored'), 'bored');
  assert.equal(lineAt('en', 'napping', 0), "Go on, I'll nap.");
  assert.equal(lineAt('pl', 'napping', 5), lineAt('pl', 'napping', 0));
});
