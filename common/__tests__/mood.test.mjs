// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCatLine, getMood, moodFace } from '../mood.ts';

const focus = { phase: 'work', nextPhase: 'shortBreak', isPaused: false, progress: 0, completedFocus: 0 };

test('focus: content, then bored, then fed up (sad, not angry)', () => {
  assert.equal(getMood({ ...focus, progress: 0.1 }), 'content');
  assert.equal(getMood({ ...focus, progress: 0.5 }), 'bored');
  assert.equal(getMood({ ...focus, progress: 0.9 }), 'fedUp');
  assert.equal(moodFace.content, 'normal');
  assert.equal(moodFace.bored, 'sad');
  assert.equal(moodFace.fedUp, 'sad');
  assert.equal(getCatLine({ ...focus, progress: 0.9 }).line, 'Please… play with me?');
});

test('pausing a focus does not calm the cat down', () => {
  assert.equal(getMood({ ...focus, isPaused: true, progress: 0.9 }), 'fedUp');
  assert.equal(getCatLine({ ...focus, isPaused: true, progress: 0.5 }).line, 'Still waiting here…');
});

test('focus ended, break not started: the cat asks to play', () => {
  const mood = getMood({ ...focus, phase: 'idle', nextPhase: 'shortBreak', completedFocus: 1 });
  assert.equal(mood, 'waiting');
  assert.equal(moodFace[mood], 'happy');
});

test('break: happy, paused break: sad', () => {
  const brk = { ...focus, phase: 'shortBreak', nextPhase: 'work' };
  assert.equal(moodFace[getMood(brk)], 'happy');
  assert.equal(moodFace[getMood({ ...brk, isPaused: true })], 'sad');
  assert.equal(getMood({ ...brk, phase: 'longBreak' }), 'playing');
});

test('idle before the first focus naps, after a break is satisfied', () => {
  assert.equal(getMood({ ...focus, phase: 'idle', nextPhase: 'work' }), 'napping');
  assert.equal(getMood({ ...focus, phase: undefined, nextPhase: 'work' }), 'napping');
  assert.equal(getMood({ ...focus, phase: 'idle', nextPhase: 'work', completedFocus: 2 }), 'satisfied');
});

test('the line is signed with the trimmed cat name when set', () => {
  assert.deepEqual(getCatLine({ ...focus, progress: 0.5 }, '  Mochi '), { name: 'Mochi', line: "I'm bored…" });
  assert.deepEqual(getCatLine({ ...focus, progress: 0.5 }, '   '), { line: "I'm bored…" });
  assert.equal(getCatLine(focus, 'x'.repeat(40)).name.length, 20);
});

test('no mood shows the angry face', () => {
  assert.ok(Object.values(moodFace).every(face => face !== 'angry'));
});

test('the cat speaks Polish when asked, English by default (#129)', () => {
  assert.equal(getCatLine({ ...focus, progress: 0.5 }).line, "I'm bored…");
  assert.equal(getCatLine({ ...focus, progress: 0.5 }, undefined, 'en').line, "I'm bored…");
  assert.equal(getCatLine({ ...focus, progress: 0.5 }, undefined, 'pl').line, 'Nudzi mi się…');
  assert.equal(getCatLine({ ...focus, isPaused: true, progress: 0.5 }, undefined, 'pl').line, 'Dalej tu czekam…');
  assert.deepEqual(getCatLine({ ...focus, progress: 0.9 }, ' Mruczek ', 'pl'), { name: 'Mruczek', line: 'Proszę… pobawisz się ze mną?' });
});

test('every mood has its own short Polish line', () => {
  const inputs = [
    { ...focus, phase: 'idle', nextPhase: 'work' },
    { ...focus, progress: 0.1 },
    { ...focus, progress: 0.5 },
    { ...focus, progress: 0.9 },
    { ...focus, phase: 'idle', nextPhase: 'shortBreak', completedFocus: 1 },
    { ...focus, phase: 'shortBreak', nextPhase: 'work' },
    { ...focus, phase: 'shortBreak', nextPhase: 'work', isPaused: true },
    { ...focus, phase: 'idle', nextPhase: 'work', completedFocus: 2 },
    { ...focus, isPaused: true },
  ];
  const lines = inputs.map(input => getCatLine(input, undefined, 'pl').line);
  assert.equal(new Set(lines).size, inputs.length);
  lines.forEach((line, i) => {
    assert.ok(line.length > 0 && line.length <= 40, `too long for one or two lines: ${line}`);
    assert.notEqual(line, getCatLine(inputs[i]).line);
  });
});
