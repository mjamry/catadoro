// Run with: yarn test   (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatDirector } from '../catDirector.ts';
import { PetCooldown, rowFor, waitingRow } from '../catAnimations.ts';
import { clips } from '../catClips.ts';

const S = 1000;
const MIN = 60 * S;

const seeded = (seed = 7) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// A director with a fake clock and a fake cat. A played clip keeps the cat busy for its real length.
const setup = (seed = 7) => {
  const h = { t: 1000, plays: [], rest: undefined, bursts: 0, busyUntil: 0 };
  const host = {
    isPlaying: () => h.t < h.busyUntil,
    play: (clip, options) => {
      h.plays.push({ t: h.t, clip, options });
      h.busyUntil = h.t + clips[clip].durationMs;
    },
    setRest: clip => { h.rest = clip; },
    burst: () => { h.bursts++; },
    random: seeded(seed),
  };
  const director = new CatDirector(host);
  h.director = director;
  h.advance = (ms, step = 250) => {
    const end = h.t + ms;
    while (h.t < end) {
      h.t = Math.min(end, h.t + step);
      director.tick(h.t);
    }
  };
  h.ctx = (c) => director.setContext({ mood: 'napping', phase: 'idle', isPaused: false, progress: 0, ...c }, h.t);
  h.clipsSince = from => h.plays.filter(p => p.t >= from).map(p => p.clip);
  h.event = e => director.event(e, h.t);
  return h;
};

test('app open, nothing started: dozing, a yawn every 60-120 s', () => {
  const h = setup();
  h.ctx({ mood: 'napping' });
  h.advance(S);
  assert.equal(h.rest, 'doze');
  h.advance(50 * S);
  assert.deepEqual(h.plays, [], 'nothing in the first minute');
  const start = h.t;
  h.advance(10 * MIN);
  // within 3 minutes of silence only yawns
  const early = h.plays.filter(p => p.t < start + 2 * MIN);
  assert.ok(early.length >= 1 && early.every(p => p.clip === 'yawn'));
  const gaps = early.slice(1).map((p, i) => p.t - early[i].t);
  assert.ok(gaps.every(g => g >= 60 * S && g <= 125 * S), `gaps ${gaps}`);
});

test('idle for 3+ minutes: peek-a-boo or a curious tilt about every 90 s, at most 3 tries, until a touch', () => {
  const h = setup();
  h.ctx({ mood: 'napping' });
  h.advance(20 * MIN);
  const nudges = h.plays.filter(p => p.clip === 'peek' || p.clip === 'tilt');
  assert.equal(nudges.length, 3, 'three tries, then quiet');
  assert.ok(nudges[0].t >= 1000 + 3 * MIN);
  assert.ok(nudges.slice(1).every((p, i) => p.t - nudges[i].t >= 88 * S && p.t - nudges[i].t <= 100 * S));
  const before = h.plays.length;
  h.advance(10 * MIN);
  assert.equal(h.plays.length, before, 'no more nudges');
  // a touch starts it over
  h.director.touch(h.t);
  h.advance(5 * MIN);
  assert.ok(h.plays.length > before && h.plays.slice(before).some(p => p.clip === 'peek' || p.clip === 'tilt'));
});

test('the extras of each moment of a focus', () => {
  const pools = [
    [{ mood: 'content', progress: 0.1 }, ['blink', 'twitch']],
    [{ mood: 'bored', progress: 0.5 }, ['sideeye', 'sigh']],
    [{ mood: 'fedUp', progress: 0.8 }, ['tear', 'droop']],
    [{ mood: 'fedUp', progress: 0.95 }, ['peek', 'tilt']],
  ];
  for (const [state, expected] of pools) {
    const h = setup();
    h.ctx({ phase: 'work', ...state });
    h.advance(10 * MIN);
    assert.ok(h.plays.length >= 8, `${state.mood} ${state.progress}: ${h.plays.length} extras`);
    assert.ok(h.plays.every(p => expected.includes(p.clip)), `${state.mood}: ${h.plays.map(p => p.clip)}`);
    assert.deepEqual([...new Set(h.plays.map(p => p.clip))].sort(), [...expected].sort(), 'both clips of the pool are used');
  }
});

test('extras come every 20-40 s in a focus and about every 30 s in the last stretch', () => {
  const h = setup();
  h.ctx({ phase: 'work', mood: 'bored', progress: 0.5 });
  h.advance(30 * MIN);
  const gaps = h.plays.slice(1).map((p, i) => p.t - h.plays[i].t);
  assert.ok(gaps.every(g => g >= 20 * S - 250 && g <= 40 * S + 6 * S + 250), `gaps ${gaps}`);

  const last = setup();
  last.ctx({ phase: 'work', mood: 'fedUp', progress: 0.95 });
  last.advance(20 * MIN);
  const lg = last.plays.slice(1).map((p, i) => p.t - last.plays[i].t);
  assert.ok(lg.every(g => g >= 29 * S && g <= 38 * S), `last stretch gaps ${lg}`);
});

test('a random extra is never the same clip twice in a row', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const h = setup(seed);
    h.ctx({ phase: 'work', mood: 'bored', progress: 0.5 });
    h.advance(60 * MIN);
    assert.ok(h.plays.length > 50);
    h.plays.slice(1).forEach((p, i) => assert.notEqual(p.clip, h.plays[i].clip, `seed ${seed}`));
  }
});

test('events interrupt; extras never interrupt anything', () => {
  const h = setup();
  h.ctx({ phase: 'work', mood: 'bored', progress: 0.5 });
  h.advance(25 * S);
  // an extra is playing (or about to): an event replaces it at once
  h.event({ type: 'focusEnd' });
  assert.ok(['bounce', 'squeeze'].includes(h.plays[h.plays.length - 1].clip));
  assert.equal(h.plays[h.plays.length - 1].t, h.t);

  // while a clip plays, nothing else starts, however long it takes
  const count = h.plays.length;
  h.director.nextAt = 0;
  h.director.tick(h.t + 10);
  assert.equal(h.plays.length, count);
});

test('focus start, reset, end and skipping a break play their one-shots', () => {
  const h = setup();
  h.ctx({ phase: 'work', mood: 'content' });
  h.event({ type: 'focusStart' });
  assert.ok(['tilt', 'twitch'].includes(h.plays.at(-1).clip));
  h.advance(10 * S);
  h.event({ type: 'focusReset' });
  assert.ok(['tilt', 'sigh'].includes(h.plays.at(-1).clip));
  h.advance(10 * S);
  h.event({ type: 'skipBreak' });
  assert.ok(['sulk', 'droop'].includes(h.plays.at(-1).clip));
});

test('+5 min in a row: sulk, then side-eye, then the angry ones; a break resets the count', () => {
  const h = setup();
  h.ctx({ mood: 'waiting' });
  const played = [];
  for (let i = 0; i < 4; i++) {
    h.event({ type: 'extend' });
    played.push(h.plays.at(-1).clip);
    h.advance(12 * S);
  }
  assert.equal(played[0], 'sulk');
  assert.equal(played[1], 'sideeye');
  assert.ok(['shake', 'yowl'].includes(played[2]));
  assert.ok(['shake', 'yowl'].includes(played[3]));

  h.event({ type: 'breakStart', long: false });
  h.advance(10 * S);
  h.event({ type: 'extend' });
  assert.equal(h.plays.at(-1).clip, 'sulk', 'the count started over');
});

test('angry clips only ever come from the third +5 min in a row', () => {
  const angry = new Set(['shake', 'yowl']);
  const h = setup(9);
  const states = [
    { phase: 'work', mood: 'content', progress: 0.1 }, { phase: 'work', mood: 'bored', progress: 0.5 },
    { phase: 'work', mood: 'fedUp', progress: 0.8 }, { phase: 'work', mood: 'fedUp', progress: 0.95, isPaused: true },
    { phase: 'idle', mood: 'waiting' }, { phase: 'idle', mood: 'napping' }, { phase: 'idle', mood: 'satisfied' },
    { phase: 'shortBreak', mood: 'playing' }, { phase: 'longBreak', mood: 'playPaused', isPaused: true },
  ];
  for (const state of states) {
    h.ctx(state);
    h.advance(20 * MIN);
  }
  h.event({ type: 'focusStart' });
  h.event({ type: 'focusEnd' });
  h.event({ type: 'breakStart', long: true });
  h.event({ type: 'breakEnd' });
  h.event({ type: 'skipBreak' });
  h.event({ type: 'backToApp' });
  assert.ok(h.plays.length > 100);
  assert.ok(h.plays.every(p => !angry.has(p.clip)), 'no angry clip without extends');
  h.event({ type: 'extend' });
  h.event({ type: 'extend' });
  h.event({ type: 'extend' });
  assert.ok(angry.has(h.plays.at(-1).clip));
});

test('a break that did not start at once: bounce every 15 s, then sulk, side-eye, yawn and sleep', () => {
  const h = setup();
  h.ctx({ phase: 'idle', mood: 'waiting' });
  h.event({ type: 'focusEnd' });
  const start = h.t;
  h.advance(12 * MIN);
  const during = (from, to) => h.plays.filter(p => p.t >= start + from && p.t < start + to).map(p => p.clip);
  const first = during(S, 2 * MIN);
  assert.ok(first.length >= 6 && first.every(c => c === 'bounce'), `first 2 min: ${first}`);
  const second = during(2 * MIN + 20 * S, 4 * MIN);
  assert.ok(second.length >= 3 && second.every(c => c === 'sulk'), `2-4 min: ${second}`);
  const third = during(4 * MIN + 20 * S, 8 * MIN);
  assert.ok(third.length >= 6 && third.every(c => c === 'sideeye'), `4-8 min: ${third}`);
  const late = during(8 * MIN - 5 * S, 12 * MIN);
  assert.deepEqual(late, ['yawn'], 'one yawn, then it sleeps');
  assert.equal(h.rest, 'doze');
});

test('waiting rows by time waited', () => {
  assert.equal(waitingRow(0).pool[0], 'bounce');
  assert.equal(waitingRow(2 * MIN).pool[0], 'sulk');
  assert.equal(waitingRow(4 * MIN).pool[0], 'sideeye');
  assert.equal(waitingRow(8 * MIN).pool[0], 'yawn');
  assert.equal(waitingRow(8 * MIN).once, true);
});

test('break starts: bounce or purr; after a wait or extends: double-take, then bounce; long: hearts', () => {
  // at once
  const a = setup();
  a.ctx({ phase: 'idle', mood: 'waiting' });
  a.event({ type: 'focusEnd' });
  a.advance(5 * S);
  a.event({ type: 'breakStart', long: false });
  assert.ok(['bounce', 'purr'].includes(a.plays.at(-1).clip));
  assert.equal(a.bursts, 0);

  // after a wait
  const b = setup();
  b.ctx({ phase: 'idle', mood: 'waiting' });
  b.event({ type: 'focusEnd' });
  b.advance(3 * MIN);
  b.event({ type: 'breakStart', long: false });
  assert.equal(b.plays.at(-1).clip, 'dtake');
  b.ctx({ phase: 'shortBreak', mood: 'playing' });
  b.advance(3 * S);
  assert.equal(b.plays.at(-1).clip, 'dtake', 'still in the double-take');
  b.advance(2 * S);
  assert.equal(b.plays.at(-1).clip, 'bounce', 'then the bounce');

  // after extends
  const c = setup();
  c.ctx({ phase: 'idle', mood: 'waiting' });
  c.event({ type: 'extend' });
  c.advance(15 * S);
  c.event({ type: 'breakStart', long: false });
  assert.equal(c.plays.at(-1).clip, 'dtake');

  // long break
  const d = setup();
  d.ctx({ phase: 'idle', mood: 'waiting' });
  d.event({ type: 'focusEnd' });
  d.advance(5 * S);
  d.event({ type: 'breakStart', long: true });
  assert.equal(d.bursts, 1);
  assert.equal(d.plays.at(-1).clip, 'purr');
});

test('during a break: purring, a squeeze or tilt every 15-30 s; paused: tear or droop every 20-30 s', () => {
  const h = setup();
  h.ctx({ phase: 'shortBreak', mood: 'playing' });
  h.advance(S);
  assert.equal(h.rest, 'purr');
  h.advance(10 * MIN);
  assert.ok(h.plays.length >= 15 && h.plays.every(p => ['squeeze', 'tilt'].includes(p.clip)));

  const p = setup();
  p.ctx({ phase: 'shortBreak', mood: 'playPaused', isPaused: true });
  p.advance(10 * MIN);
  assert.ok(p.plays.length >= 15 && p.plays.every(x => ['tear', 'droop'].includes(x.clip)));
  assert.equal(p.rest, null);
});

test('a paused focus: peek-a-boo or double-take every 30-60 s', () => {
  const h = setup();
  h.ctx({ phase: 'work', mood: 'bored', progress: 0.5, isPaused: true });
  h.advance(20 * MIN);
  assert.ok(h.plays.length >= 15 && h.plays.every(p => ['peek', 'dtake'].includes(p.clip)));
});

test('break ends: happy squeeze, then a yawn, then dozing', () => {
  const h = setup();
  h.ctx({ phase: 'shortBreak', mood: 'playing' });
  h.advance(5 * S);
  h.ctx({ phase: 'idle', mood: 'satisfied' });
  h.event({ type: 'breakEnd' });
  assert.equal(h.plays.at(-1).clip, 'squeeze');
  h.advance(clips.squeeze.durationMs + S);
  assert.equal(h.plays.at(-1).clip, 'yawn');
  h.advance(clips.yawn.durationMs + S);
  assert.equal(h.rest, 'doze');
});

test('back to the app: a double-take, only in the middle of a focus', () => {
  const h = setup();
  h.ctx({ phase: 'work', mood: 'bored', progress: 0.5 });
  h.event({ type: 'backToApp' });
  assert.equal(h.plays.at(-1).clip, 'dtake');
  const count = h.plays.length;
  h.ctx({ phase: 'idle', mood: 'napping' });
  h.event({ type: 'backToApp' });
  assert.equal(h.plays.length, count, 'nothing when no focus is running');
});

test('nothing plays in the background or with the screen off; coming back starts the timers afresh', () => {
  const h = setup();
  h.ctx({ phase: 'work', mood: 'bored', progress: 0.5 });
  h.advance(5 * S);
  h.director.setActive(false, h.t);
  const count = h.plays.length;
  h.advance(10 * MIN);
  assert.equal(h.plays.length, count);
  assert.equal(h.director.pet(h.t), null, 'no petting either');
  h.director.setActive(true, h.t);
  h.advance(10 * S);
  assert.equal(h.plays.length, count, 'not at once on return');
  h.advance(60 * S);
  assert.ok(h.plays.length > count);
});

test('petting: by mood, at most once per 2 s, and it counts as a touch', () => {
  const calm = setup();
  calm.ctx({ phase: 'shortBreak', mood: 'playing' });
  assert.equal(calm.director.pet(calm.t), 'purr');
  assert.equal(calm.director.pet(calm.t + PetCooldown - 1), null, 'too soon');
  calm.t += PetCooldown + 1;
  calm.busyUntil = 0;
  assert.equal(calm.director.pet(calm.t), 'purr');

  const sad = setup();
  sad.ctx({ phase: 'work', mood: 'fedUp', progress: 0.8 });
  assert.ok(['sigh', 'sideeye'].includes(sad.director.pet(sad.t)));

  // a napping cat does a double-take first
  const nap = setup();
  nap.ctx({ mood: 'napping' });
  assert.equal(nap.director.pet(nap.t), 'dtake');
  assert.equal(nap.plays.at(-1).clip, 'dtake');
  nap.advance(clips.dtake.durationMs + S);
  assert.equal(nap.plays.at(-1).clip, 'purr');

  // a waiting cat is excited again, and its patience starts over
  const wait = setup();
  wait.ctx({ phase: 'idle', mood: 'waiting' });
  wait.event({ type: 'focusEnd' });
  wait.advance(5 * MIN);
  assert.equal(wait.director.pet(wait.t), 'bounce');
  wait.advance(clips.bounce.durationMs + 20 * S);
  assert.ok(wait.plays.slice(-2).every(p => p.clip === 'bounce'), 'back to the first stage');

  // a tap resets the nudges
  const nudged = setup();
  nudged.ctx({ mood: 'napping' });
  nudged.advance(20 * MIN);
  const before = nudged.plays.length;
  nudged.director.pet(nudged.t);
  nudged.advance(10 * MIN);
  assert.ok(nudged.plays.length - before > 3, 'nudging resumed after the tap');
});

test('rows: the right one for each moment', () => {
  const none = { waitedMs: 0, idleMs: 0, nudgesUsed: 0 };
  assert.equal(rowFor({ mood: 'content', phase: 'work', isPaused: false, progress: 0.2 }, none).key, 'focus-early');
  assert.equal(rowFor({ mood: 'bored', phase: 'work', isPaused: false, progress: 0.5 }, none).key, 'focus-middle');
  assert.equal(rowFor({ mood: 'fedUp', phase: 'work', isPaused: false, progress: 0.8 }, none).key, 'focus-late');
  assert.equal(rowFor({ mood: 'fedUp', phase: 'work', isPaused: false, progress: 0.9 }, none).key, 'focus-last');
  assert.equal(rowFor({ mood: 'bored', phase: 'work', isPaused: true, progress: 0.5 }, none).key, 'focus-paused');
  assert.equal(rowFor({ mood: 'playing', phase: 'longBreak', isPaused: false, progress: 0.1 }, none).rest, 'purr');
  assert.equal(rowFor({ mood: 'playPaused', phase: 'shortBreak', isPaused: true, progress: 0.1 }, none).key, 'break-paused');
  assert.equal(rowFor({ mood: 'waiting', phase: 'idle', isPaused: false, progress: 0 }, none).key, 'waiting-0');
  assert.equal(rowFor({ mood: 'napping', phase: 'idle', isPaused: false, progress: 0 }, { waitedMs: 0, idleMs: 4 * MIN, nudgesUsed: 3 }).key, 'idle-quiet');
});

test('extras of a calm or sad focus play on the face the cat wears, not on their own (#123)', () => {
  for (const [state, keep] of [
    [{ phase: 'work', mood: 'content', progress: 0.1 }, true],
    [{ phase: 'work', mood: 'bored', progress: 0.5 }, true],
    [{ phase: 'work', mood: 'bored', isPaused: true, progress: 0.5 }, true],
    // the hopeful last stretch and the break bring their own happier face
    [{ phase: 'work', mood: 'fedUp', progress: 0.95 }, false],
    [{ phase: 'shortBreak', mood: 'playing', progress: 0.2 }, false],
  ]) {
    const h = setup();
    h.ctx(state);
    h.advance(10 * MIN);
    assert.ok(h.plays.length >= 5, JSON.stringify(state));
    assert.ok(h.plays.every(p => (p.options?.keepMood === true) === keep), `${JSON.stringify(state)} keepMood ${keep}`);
  }
});

test('a tap on a sad cat plays its sigh on the sad face; a tap on a happy cat purrs on its own face (#123)', () => {
  const sad = setup();
  sad.ctx({ phase: 'work', mood: 'bored', progress: 0.5 });
  sad.director.pet(sad.t);
  assert.equal(sad.plays[sad.plays.length - 1].options?.keepMood, true);
  const calm = setup();
  calm.ctx({ phase: 'idle', mood: 'satisfied' });
  calm.director.pet(calm.t);
  assert.equal(calm.plays[calm.plays.length - 1].options?.keepMood, undefined);
});

test('the resting loop follows the situation at once, even under a clip that still plays (#123)', () => {
  const h = setup();
  h.ctx({ phase: 'idle', mood: 'napping' });
  h.advance(1 * S);
  assert.equal(h.rest, 'doze');

  // a focus starts: its clip plays, and the dozing loop must not come back after it
  h.event({ type: 'focusStart' });
  h.ctx({ phase: 'work', mood: 'content', progress: 0 });
  h.advance(250);
  assert.ok(h.director.host.isPlaying(), 'the focus-start clip is still playing');
  assert.equal(h.rest, null, 'no dozing under or after it');

  // a break is skipped: no purring loop after the sulk
  const b = setup();
  b.ctx({ phase: 'shortBreak', mood: 'playing' });
  b.advance(1 * S);
  assert.equal(b.rest, 'purr');
  b.event({ type: 'skipBreak' });
  b.ctx({ phase: 'work', mood: 'content', progress: 0 });
  b.advance(250);
  assert.equal(b.rest, null);
});
