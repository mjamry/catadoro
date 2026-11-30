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

// Situational lines (#136).
import { SituationChance, Situations, lineForPick, pickLine, situationPoolSize, situationsFor } from '../catLines.ts';
import { situationLinesEn } from '../i18n/en/situationLines.ts';
import { situationLinesPl } from '../i18n/pl/situationLines.ts';

const plain = { hour: 13, focusToday: 2, extended: false, streakDays: 0 };

test('each situation applies only when it is true, and only to moods it suits', () => {
  assert.deepEqual(situationsFor(plain, 'content'), []);
  assert.deepEqual(situationsFor({ ...plain, hour: 7 }, 'content'), ['morning']);
  assert.deepEqual(situationsFor({ ...plain, hour: 7 }, 'fedUp'), []);
  assert.deepEqual(situationsFor({ ...plain, hour: 23 }, 'playing'), ['evening']);
  assert.deepEqual(situationsFor({ ...plain, hour: 2 }, 'napping'), ['evening']);
  assert.deepEqual(situationsFor({ ...plain, focusToday: 0 }, 'content'), ['firstFocus']);
  assert.deepEqual(situationsFor({ ...plain, extended: true }, 'bored'), ['afterExtend']);
  assert.deepEqual(situationsFor({ ...plain, streakDays: 3 }, 'satisfied'), ['streak']);
  assert.deepEqual(situationsFor({ ...plain, streakDays: 2 }, 'satisfied'), []);
});

test('situation pools: same size in both languages, unique, short', () => {
  for (const situation of Situations) {
    assert.equal(situationLinesPl[situation].length, situationLinesEn[situation].length, situation);
    assert.ok(situationPoolSize(situation) >= 3, situation);
    for (const pool of [situationLinesEn[situation], situationLinesPl[situation]]) {
      assert.equal(new Set(pool).size, pool.length);
      pool.forEach(line => assert.ok(line.length <= 50, `too long: ${line}`));
    }
  }
});

test('a situation takes over only now and then, never when none applies', () => {
  const none = () => [];
  assert.equal(pickLine('content', plain, none, () => 0).situation, undefined);
  const morning = { ...plain, hour: 8 };
  assert.equal(pickLine('content', morning, none, () => 0).situation, 'morning');
  assert.equal(pickLine('content', morning, none, () => SituationChance + 0.01).situation, undefined);
  const pick = pickLine('content', morning, none, () => 0);
  assert.equal(lineForPick('pl', 'content', pick), situationLinesPl.morning[pick.index]);
  assert.equal(lineForPick('en', 'content', { index: 0 }), "I'm fine. Do your thing.");
});
