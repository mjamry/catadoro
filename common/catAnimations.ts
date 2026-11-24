// When the cat animates (#102): the agreed animation map as data. Pure, no imports of values.
// Spec with previews: .dev/ux-proposal/faces/animation-map.html (the full table is also in issue #102).

import type { ClipName } from './catClips.ts';
import type { Mood } from './mood.ts';
import type { Phase } from './cycle.ts';

export const Second = 1000;
export const Minute = 60 * Second;

export type DirectorContext = {
  mood: Mood;
  phase: 'idle' | Phase | undefined;
  isPaused: boolean;
  // Elapsed part of the running phase, 0..1.
  progress: number;
};

// What the cat does in one situation: a clip it loops while nothing else plays (`rest`), and extras picked
// at random from `pool`, one every `every` milliseconds (min, max).
export type Row = {
  // Rows with the same key are the same situation: the timer for the next extra is not restarted.
  key: string;
  rest: ClipName | null;
  pool: ClipName[];
  every: [number, number];
  // Plays one extra at once when the row starts, then none (a cat that dozes off).
  once?: boolean;
  // The extras play on the face the cat wears (a bored cat sighs with a bored face) instead of their own (#123).
  keepFace?: boolean;
};

// The sad moods: a tap on the cat gets a sigh or a side-glance on the sad face, not a smile.
export const keepsFace = (mood: Mood): boolean => mood === 'bored' || mood === 'fedUp' || mood === 'playPaused';

// Idle for this long with the screen on and nobody touching: the cat nudges for attention.
export const IdleNudgeAfter = 3 * Minute;
export const MaxNudges = 3;
// A break that did not start within this long counts as "after a wait".
export const LongWait = 2 * Minute;
// Late in a focus the cat is hopeful again.
export const LastStretchFrom = 0.9;

const none = (key: string, rest: ClipName | null = null): Row => ({ key, rest, pool: [], every: [Infinity, Infinity] });

// Escalation while a finished focus waits for its break to start: excited, sulky, judgy, asleep.
export const waitingRow = (waitedMs: number): Row => {
  if (waitedMs < 2 * Minute) return { key: 'waiting-0', rest: null, pool: ['bounce'], every: [15 * Second, 15 * Second] };
  if (waitedMs < 4 * Minute) return { key: 'waiting-2', rest: null, pool: ['sulk'], every: [30 * Second, 30 * Second] };
  if (waitedMs < 8 * Minute) return { key: 'waiting-4', rest: null, pool: ['sideeye'], every: [30 * Second, 30 * Second] };
  return { key: 'waiting-8', rest: 'doze', pool: ['yawn'], every: [Infinity, Infinity], once: true };
};

// Nothing started: asleep, yawning now and then, and after a while nudging for a game.
export const idleRow = (idleMs: number, nudgesUsed: number): Row => {
  if (idleMs < IdleNudgeAfter) return { key: 'idle-yawn', rest: 'doze', pool: ['yawn'], every: [60 * Second, 120 * Second] };
  if (nudgesUsed < MaxNudges) return { key: 'idle-nudge', rest: 'doze', pool: ['peek', 'tilt'], every: [90 * Second, 90 * Second] };
  return none('idle-quiet', 'doze');
};

// The situation the cat is in right now: what it loops and which extras it picks.
export const rowFor = (ctx: DirectorContext, state: { waitedMs: number; idleMs: number; nudgesUsed: number }): Row => {
  if (ctx.phase === 'work') {
    if (ctx.isPaused) return { key: 'focus-paused', rest: null, pool: ['peek', 'dtake'], every: [30 * Second, 60 * Second], keepFace: true };
    if (ctx.progress >= LastStretchFrom) return { key: 'focus-last', rest: null, pool: ['peek', 'tilt'], every: [30 * Second, 30 * Second] };
    if (ctx.mood === 'fedUp') return { key: 'focus-late', rest: null, pool: ['tear', 'droop'], every: [20 * Second, 40 * Second] };
    if (ctx.mood === 'bored') return { key: 'focus-middle', rest: null, pool: ['sideeye', 'sigh'], every: [20 * Second, 40 * Second], keepFace: true };
    return { key: 'focus-early', rest: null, pool: ['blink', 'twitch'], every: [20 * Second, 40 * Second], keepFace: true };
  }
  if (ctx.phase === 'shortBreak' || ctx.phase === 'longBreak') {
    if (ctx.isPaused) return { key: 'break-paused', rest: null, pool: ['tear', 'droop'], every: [20 * Second, 30 * Second] };
    return { key: 'break-play', rest: 'purr', pool: ['squeeze', 'tilt'], every: [15 * Second, 30 * Second] };
  }
  // idle
  if (ctx.mood === 'waiting') return waitingRow(state.waitedMs);
  return idleRow(state.idleMs, state.nudgesUsed);
};

// One-shot clips for events (the director picks one at random).
export const EventClips = {
  focusStart: ['tilt', 'twitch'],
  focusReset: ['tilt', 'sigh'],
  focusEnd: ['bounce', 'squeeze'],
  // +5 min in a row: first sulk, then judge, then (third and later) the only angry ones
  extend: [['sulk'], ['sideeye'], ['shake', 'yowl']],
  breakStart: ['bounce', 'purr'],
  skipBreak: ['sulk', 'droop'],
} satisfies Record<string, ClipName[] | ClipName[][]>;

// Petting (#103): what a tap does in each mood, and for how long it is ignored after a tap.
export const PetCooldown = 2 * Second;
export const petClips: Record<Mood, ClipName[]> = {
  napping: ['purr'],
  content: ['purr'],
  playing: ['purr'],
  satisfied: ['purr'],
  bored: ['sigh', 'sideeye'],
  fedUp: ['sigh', 'sideeye'],
  playPaused: ['sigh', 'sideeye'],
  waiting: ['bounce'],
};
