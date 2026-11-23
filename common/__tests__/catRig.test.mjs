// Run with: yarn test   (node --experimental-strip-types --test)
// The rig is tested with small made-up clips; the real clips are tested in catClips.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatRig, MOODS, POSES, earPaths, earPoseAt, heartBurst, heartLoop, isRestPose, kf, warpPoint, zzFrames } from '../catRig.ts';
import { earsPath, headPath, outlinePath } from '../../components/mascot/mascotPaths.ts';

const fakeClips = {
  hop: { label: 'Hop', mood: 'happy', durationMs: 1500, frame: p => ({ popY: -16 * Math.sin(Math.PI * p) }) },
  nod: { label: 'Nod', mood: 'neutral', durationMs: 2000, frame: p => ({ rigRot: 10 * p }) },
  doze: { label: 'Doze', mood: 'sleepy', durationMs: 3600, frame: () => ({}) },
  growl: { label: 'Growl', mood: 'angry', durationMs: 3000, frame: p => (p >= 0.5 && p < 0.8 ? { yowl: true } : {}) },
  flap: {
    label: 'Flap',
    mood: 'neutral',
    durationMs: 3000,
    frame: p => ({ ears: earPoseAt([[0, 'rest'], [0.5, 'back'], [1, 'rest']], p) }),
  },
};

const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const newRig = (seed = 3) => new CatRig(fakeClips, seeded(seed));
const run = (rig, from, to, step = 16) => {
  let params;
  for (let t = from; t <= to; t += step) params = rig.update(t);
  return params;
};

test('keyframes ease between values and stay flat outside', () => {
  const keys = [[0.2, 0], [0.6, 10]];
  assert.equal(kf(keys, 0), 0);
  assert.equal(kf(keys, 0.2), 0);
  assert.ok(Math.abs(kf(keys, 0.4) - 5) < 1e-9);
  assert.equal(kf(keys, 0.6), 10);
  assert.equal(kf(keys, 1), 10);
  assert.ok(kf(keys, 0.3) < 2.5, 'ease-in at the start');
});

test('ear poses: the rest pose gives the original shapes, others move only the ears', () => {
  assert.ok(isRestPose(POSES.rest));
  assert.deepEqual(earPaths(POSES.rest), { head: headPath, ears: earsPath, outline: outlinePath });

  const back = earPaths(POSES.back);
  assert.notEqual(back.head, headPath);
  assert.notEqual(back.ears, earsPath);
  assert.notEqual(back.outline, outlinePath);
  // same number of points: it is still one closed shape
  const count = s => (s.match(/-?\d*\.?\d+,-?\d*\.?\d+/g) || []).length;
  assert.equal(count(back.head), count(headPath));
  assert.equal(count(back.outline), count(outlinePath));

  // the chin and cheeks do not move; the tip of the left ear does
  assert.deepEqual(warpPoint(50, 80, POSES.droop), [50, 80]);
  assert.deepEqual(warpPoint(2, 60, POSES.droop), [2, 60]);
  const tip = warpPoint(3, 1, POSES.twL);
  assert.ok(Math.hypot(tip[0] - 3, tip[1] - 1) > 1, 'the ear tip moves');
  // mirrored ears move in mirrored directions
  const left = warpPoint(3, 1, { ...POSES.rest, l: 20 });
  const right = warpPoint(97, 1, { ...POSES.rest, r: -20 });
  assert.ok(Math.abs((left[0] - 3) + (right[0] - 97)) < 1.5);
});

test('ear keyframes ease between poses', () => {
  const keys = [[0, 'rest'], [1, 'back']];
  assert.deepEqual(earPoseAt(keys, 0), POSES.rest);
  assert.deepEqual(earPoseAt(keys, 1), POSES.back);
  const mid = earPoseAt(keys, 0.5);
  assert.ok(Math.abs(mid.l - POSES.back.l / 2) < 1e-9 && mid.ls < 1 && mid.ls > POSES.back.ls);
});

test('the mood is a dial: a new mood fades in over a fraction of a second', () => {
  const rig = newRig();
  rig.update(0);
  rig.setMood('sad');
  const early = rig.update(30);
  assert.ok(early.mFrown > 0 && early.mFrown < 0.6, `frown ${early.mFrown}`);
  assert.ok(early.mNeutral > 0.4, 'the old mouth is still fading out');
  const settled = run(rig, 46, 1500);
  assert.ok(settled.mFrown > 0.99 && settled.mNeutral < 0.01);
  assert.ok(Math.abs(settled.lidAngleL - MOODS.sad.face.lidAngleL) < 0.2);
  assert.ok(settled.earL < -20, 'ears droop');
});

test('a clip plays once, then hands back to the mood; a new clip replaces the old without a callback', () => {
  const rig = newRig();
  const ended = [];
  rig.onClipEnd = name => ended.push(name);
  rig.setMood('content');
  rig.update(0);
  rig.play('hop', 100);
  assert.equal(rig.playing, 'hop');
  assert.equal(rig.moodNow, 'happy');
  const mid = rig.update(100 + 750);
  assert.ok(mid.popY < -15, 'in the air');
  assert.equal(rig.playing, 'hop');
  rig.update(100 + 1600);
  assert.equal(rig.playing, null);
  assert.deepEqual(ended, ['hop']);
  assert.equal(rig.moodNow, 'content');

  rig.play('flap', 5000);
  rig.update(5100);
  rig.play('nod', 5200);
  assert.equal(rig.playing, 'nod');
  rig.update(5300);
  assert.deepEqual(ended, ['hop'], 'the replaced clip does not report an end');
});

test('an unknown clip is ignored', () => {
  const rig = newRig();
  rig.update(0);
  rig.play('moonwalk', 10);
  assert.equal(rig.playing, null);
});

test('a looping clip keeps going; a rest clip plays whenever nothing else does', () => {
  const rig = newRig();
  rig.update(0);
  rig.play('nod', 0, { loop: true });
  rig.update(60000);
  assert.equal(rig.playing, 'nod');
  rig.stop();
  assert.equal(rig.playing, null);

  rig.setRest('doze', 70000);
  rig.update(70001);
  assert.equal(rig.moodNow, 'sleepy');
  rig.play('hop', 71000);
  assert.equal(rig.moodNow, 'happy');
  rig.update(73000);
  assert.equal(rig.moodNow, 'sleepy', 'back to the rest clip');
  rig.setRest(null, 74000);
  assert.equal(rig.moodNow, 'neutral');
});

test('ears keep their last pose when a clip ends, then ease to the mood', () => {
  const rig = newRig();
  rig.setMood('neutral');
  rig.update(0);
  rig.play('flap', 0);
  const during = rig.update(1500);
  assert.ok(during.earL < -30, 'ears back');
  const after = run(rig, 3001, 3040);
  assert.equal(rig.playing, null);
  assert.ok(after.earL <= 0 && after.earL > -40);
});

test('a yowl squeezes the eyes and opens the mouth, in the angry mood and only in its window', () => {
  const rig = newRig();
  rig.update(0);
  rig.play('growl', 0);
  const before = rig.update(0.2 * 3000);
  assert.equal(before.mOpen, 0);
  const during = rig.update(0.6 * 3000);
  assert.equal(during.eyesSquint, 1);
  assert.equal(during.eyesOpen, 0);
  assert.equal(during.mOpen, 1);
  assert.equal(during.blink, 0);
  const after = rig.update(0.9 * 3000);
  assert.equal(after.mOpen, 0);
});

test('breathing is always on and stays small', () => {
  const rig = newRig();
  let max = 0;
  let min = 9;
  for (let t = 0; t < 7200; t += 50) {
    const p = rig.update(t);
    max = Math.max(max, p.breathSy);
    min = Math.min(min, p.breathSy);
  }
  assert.ok(min >= 1 && max <= 1.0301 && max > 1.029);
});

test('blinks: random, now and then twice in a row, only with open eyes', () => {
  const rig = newRig(11);
  rig.setMood('neutral');
  const blinkStarts = [];
  let wasShut = false;
  for (let t = 0; t < 60000; t += 10) {
    const p = rig.update(t);
    const shut = p.blink > 0.5;
    if (shut && !wasShut) blinkStarts.push(t);
    wasShut = shut;
  }
  assert.ok(blinkStarts.length >= 8 && blinkStarts.length <= 40, `${blinkStarts.length} blinks in a minute`);
  const gaps = blinkStarts.slice(1).map((t, i) => t - blinkStarts[i]);
  assert.ok(gaps.every(g => g >= 250), 'no two blinks overlap');
  assert.ok(gaps.filter(g => g > 1500).length >= gaps.length / 2, 'mostly single blinks, seconds apart');

  const sleeper = newRig(11);
  sleeper.setMood('sleepy');
  let blinked = false;
  for (let t = 0; t < 30000; t += 10) if (sleeper.update(t).blink > 0.01) blinked = true;
  assert.equal(blinked, false, 'a sleeping cat does not blink');
});

test("sleeping z's and hearts", () => {
  const rig = newRig();
  rig.setMood('sleepy');
  const asleep = run(rig, 0, 3000);
  assert.ok(asleep.zzs.some(z => z.o > 0.1));
  assert.ok(zzFrames(0).every(z => z.o === 0 || z.s >= 0.6));
  const awake = newRig();
  awake.setMood('neutral');
  assert.ok(run(awake, 0, 3000).zzs.every(z => z.o === 0));

  const loop = heartLoop(500);
  assert.equal(loop.length, 3);
  assert.ok(loop.every(h => h.o >= 0 && h.o <= 1));
  assert.ok(new Set(loop.map(h => h.y.toFixed(3))).size === 3, 'the three hearts are at different heights');

  const rig2 = newRig();
  rig2.update(0);
  rig2.burst(100);
  const burst = rig2.update(400);
  assert.ok(burst.burst.some(h => h.o > 0));
  assert.equal(heartBurst(0).length, 6);
  run(rig2, 416, 3000);
  assert.ok(rig2.update(3016).burst.every(h => h.o === 0), 'the burst is over');
});

test('reduced motion: the face changes at once, nothing moves', () => {
  const rig = newRig();
  rig.reduceMotion = true;
  rig.setMood('sad');
  rig.update(0);
  const p = rig.update(16);
  assert.equal(p.mFrown, 1);
  assert.equal(p.breathSy, 1);
  assert.equal(p.blink, 0);
  rig.play('hop', 16);
  const q = rig.update(800);
  assert.equal(q.popY, 0);
  assert.equal(q.rigY, 0);
});
