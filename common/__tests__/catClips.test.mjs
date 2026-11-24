// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatRig, MOODS } from '../catRig.ts';
import { clipNames, clips } from '../catClips.ts';

const seeded = (seed = 5) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const newRig = () => new CatRig(clips, seeded());

const names = ['blink', 'breathe', 'twitch', 'tilt', 'sideeye', 'sigh', 'tear', 'droop', 'yowl', 'shake', 'sulk', 'bounce', 'squeeze', 'purr', 'doze', 'yawn', 'peek', 'dtake'];

test('there are the 18 clips of the prototype, each with a label, a mood and a length', () => {
  assert.deepEqual([...clipNames].sort(), [...names].sort());
  const moods = new Set(Object.keys(MOODS));
  for (const name of clipNames) {
    const def = clips[name];
    assert.ok(def.label.length > 0, name);
    assert.ok(def.durationMs >= 1000 && def.durationMs <= 6000, `${name} length`);
    assert.ok(moods.has(def.mood), `${name} mood`);
  }
});

test('every clip is finite all the way through and ends with the body at rest', () => {
  for (const name of clipNames) {
    const def = clips[name];
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const frame = def.frame(Math.min(1, p), p * def.durationMs);
      for (const [key, value] of Object.entries(frame)) {
        if (typeof value === 'number') assert.ok(Number.isFinite(value), `${name}.${key} at ${p}`);
      }
    }
    const start = def.frame(0, 0);
    const end = def.frame(1, def.durationMs);
    // (purr is a loop that sways from side to side, so its turn is not at rest)
    for (const key of name === 'purr' ? ['popY', 'faceX'] : ['rigRot', 'popY', 'jigX', 'faceX']) {
      assert.ok(Math.abs(end[key] ?? 0) < 1e-6, `${name} ends with ${key} at rest`);
    }
    if (name !== 'peek') assert.ok(Math.abs(start.rigY ?? 0) < 1e-6, `${name} starts with the head in place`);
  }
});

test('peek comes up from below the picture and goes back', () => {
  const frame = p => clips.peek.frame(p, p * clips.peek.durationMs);
  assert.equal(frame(0).rigY, 96);
  assert.ok(frame(0.4).rigY < 30);
  assert.equal(frame(1).rigY, 96);
});

test('bounce: hops up and lands, once, then the cat is back to its mood', () => {
  const rig = newRig();
  const ended = [];
  rig.onClipEnd = name => ended.push(name);
  rig.setMood('content');
  rig.update(0);
  rig.play('bounce', 100);
  assert.equal(rig.moodNow, 'happy');
  const top = rig.update(100 + 0.34 * 1500);
  assert.ok(top.popY <= -15, `top of the hop ${top.popY}`);
  const landed = rig.update(100 + 0.55 * 1500);
  assert.ok(landed.popY > -2 && landed.popSy < 1, 'squashed on landing');
  rig.update(100 + 1600);
  assert.deepEqual(ended, ['bounce']);
  assert.equal(rig.moodNow, 'content');
});

test('the grumpy clips: eyes squeezed and mouth open only in their window, ears back for shake', () => {
  for (const [name, window] of [['yowl', [0.6, 0.85]], ['shake', [0.53, 0.86]]]) {
    const def = clips[name];
    const rig = newRig();
    rig.update(0);
    rig.play(name, 0);
    const before = rig.update((window[0] - 0.1) * def.durationMs);
    assert.equal(before.mOpen, 0, `${name} before`);
    const inside = rig.update(((window[0] + window[1]) / 2) * def.durationMs);
    assert.equal(inside.eyesSquint, 1, `${name} squeezed`);
    assert.equal(inside.mOpen, 1, `${name} open`);
    assert.ok(Math.abs(inside.jigX) > 0 || Math.abs(inside.jigRot) > 0, `${name} trembles`);
    if (name === 'shake') assert.ok(inside.earL < -30 && inside.earR > 30, 'ears back');
    const after = rig.update((window[1] + 0.05) * def.durationMs);
    assert.equal(after.mOpen, 0, `${name} after`);
  }
});

test('sulk turns the face away and lifts the chin, then comes back', () => {
  const frame = p => clips.sulk.frame(p, p * clips.sulk.durationMs);
  assert.equal(frame(0).faceX, 0);
  assert.equal(frame(0.5).faceX, -7);
  assert.ok(frame(0.5).faceSx < 1 && frame(0.5).rigRot < 0);
  assert.equal(frame(1).faceX, 0);
});

test('tear drops from the eye and fades; yawn opens the mouth wide in the middle', () => {
  const tear = p => clips.tear.frame(p, p * clips.tear.durationMs).tear;
  assert.equal(tear(0).o, 0);
  assert.equal(tear(0.4).o, 1);
  assert.ok(tear(0.65).y === 8 && tear(0.9).o === 0);
  const yawn = p => clips.yawn.frame(p, p * clips.yawn.durationMs);
  assert.equal(yawn(0.1).mOpen, 0);
  assert.equal(yawn(0.54).mOpen, 1);
  assert.ok(yawn(0.54).mOpenSy > 1.3 && yawn(0.54).breathSy > 1.05);
  assert.equal(yawn(0.9).mOpen, 0);
});

test('purr trembles, sways and floats hearts; squeeze pulses the happy face', () => {
  const purr = clips.purr.frame(0.3, 700);
  assert.ok(Math.abs(purr.jigX) <= 0.35 + 1e-9 && purr.hearts.length === 3);
  assert.ok(purr.rigRot >= -3 && purr.rigRot <= 3);
  const peak = clips.squeeze.frame(0.5, 900);
  const rest = clips.squeeze.frame(0, 0);
  assert.ok(peak.squintSx > rest.squintSx && peak.squintSy < rest.squintSy && peak.blush > rest.blush);
});

test('the eye clips move the pupils and lids', () => {
  const side = clips.sideeye.frame(0.5, 3000);
  assert.ok(side.pupilX > 3 && side.lidDy > 2.5);
  const glance = clips.blink.frame(0.4, 2000);
  assert.equal(glance.pupilX, -3);
  const dtake = p => clips.dtake.frame(p, p * clips.dtake.durationMs);
  assert.equal(dtake(0.1).pupilX, 3);
  assert.equal(dtake(0.5).pupilX, 0);
  assert.ok(dtake(0.5).lidDy < -5, 'eyes wide open');
  const tilt = p => clips.tilt.frame(p, p * clips.tilt.durationMs);
  assert.ok(tilt(0.3).rigRot < -10 && tilt(0.7).rigRot > 8);
});

test('twitch flicks one ear then the other; droop and sigh move the ears', () => {
  const rig = newRig();
  rig.update(0);
  rig.play('twitch', 0);
  const left = rig.update(0.335 * 4200);
  assert.ok(left.earL < -15 && left.earR === 0);
  const right = rig.update(0.735 * 4200);
  assert.ok(right.earR > 15 && Math.abs(right.earL) < 2);
  assert.ok(clips.droop.frame(0.5, 2500).ears.l < -30);
  assert.ok(clips.sigh.frame(0.5, 2500).ears.l < -20);
});

test('keepMood: a clip plays on the own open-eyed face of the cat; clips that need open eyes still bring them (#123)', () => {
  const rig = newRig();
  rig.setMood('sad');
  rig.update(0);
  rig.play('tilt', 100);
  assert.equal(rig.moodNow, 'content', 'a tilt brings its own hopeful face');
  rig.play('sigh', 100);
  assert.equal(rig.moodNow, 'sad', 'the neutral clips (sigh, side-eye, blink, twitch, double-take) keep the face');
  rig.play('tilt', 100, { keepMood: true });
  assert.equal(rig.moodNow, 'sad', 'a clip can be asked to keep the face too');
  rig.update(100 + 6000);
  assert.equal(rig.moodNow, 'sad');

  // a happy cat has its eyes squeezed shut, so a glance must open them
  rig.setMood('happy');
  rig.play('sideeye', 10000);
  assert.equal(rig.moodNow, 'neutral');
  // a content cat keeps its smile through an ear twitch at the start of a focus
  rig.setMood('content');
  rig.play('twitch', 20000);
  assert.equal(rig.moodNow, 'content');
});

test('the first frame already wears the cat\'s mood: no neutral glare easing into a sleepy face (#123)', () => {
  const rig = newRig();
  rig.setMood('sleepy');
  const first = rig.update(5000);
  assert.equal(first.eyesClosed, 1);
  assert.equal(first.eyesOpen, 0);
  const content = newRig();
  content.setMood('content');
  const p = content.update(100);
  assert.equal(p.mSmile, 1);
});
