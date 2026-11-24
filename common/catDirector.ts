// The animation director (#102, #103): decides which clip the cat plays from what the session is doing.
// Pure: time, randomness and the cat itself come in through `host`, so the rules are unit tested with a fake clock.
//
// Rules (from the agreed map, see catAnimations.ts):
//  - every situation has a row: a resting clip, and extras picked at random from a pool every N seconds;
//    an extra is never the same as the one before it
//  - events (focus starts, +5 min, a break starts ...) play at once and interrupt; extras never interrupt anything
//  - the cat is sad, never angry, except on the third +5 min in a row
//  - nothing plays while the app is in the background or the screen is off

import { EventClips, LongWait, PetCooldown, keepsFace, petClips, rowFor, type DirectorContext, type Row } from './catAnimations.ts';
import type { ClipName } from './catClips.ts';

export type DirectorHost = {
  // A one-shot clip is playing right now.
  isPlaying: () => boolean;
  // keepMood: play on the face the cat wears now (see PlayOptions in catRig.ts).
  play: (clip: ClipName, options?: { keepMood?: boolean }) => void;
  setRest: (clip: ClipName | null) => void;
  burst: () => void;
  random: () => number;
};

export type DirectorEvent =
  | { type: 'focusStart' }
  | { type: 'focusReset' }
  | { type: 'focusEnd' }
  | { type: 'breakStart'; long: boolean }
  | { type: 'breakEnd' }
  | { type: 'skipBreak' }
  | { type: 'extend' }
  | { type: 'backToApp' };

const between = (random: () => number, [min, max]: [number, number]) => min + random() * (max - min);

export class CatDirector {
  host: DirectorHost;
  ctx: DirectorContext | null = null;
  active = true;
  row: Row | null = null;
  // A row that plays one extra when it starts and then none (a cat that dozes off), waiting for the cat to be free.
  onceRow: Row | null = null;
  nextAt = Infinity;
  lastExtra: ClipName | null = null;
  // Clips waiting for the current one to end (a double-take, then a bounce).
  queue: ClipName[] = [];
  // How many +5 min in a row; a break that is played resets it.
  extendCount = 0;
  // When the finished focus started waiting for its break (0 = not waiting).
  waitingSince = 0;
  // When the cat was last touched or last had nothing to do.
  idleSince = 0;
  nudges = 0;
  lastPetAt = -Infinity;

  constructor(host: DirectorHost) {
    this.host = host;
  }

  pick(pool: ClipName[], avoid: ClipName | null): ClipName {
    const choices = pool.length > 1 && avoid ? pool.filter(c => c !== avoid) : pool;
    return choices[Math.floor(this.host.random() * choices.length) % choices.length];
  }

  // An event clip: plays at once, replaces whatever plays, drops anything queued.
  playNow(pool: ClipName[], queue: ClipName[] = [], keepMood = false): ClipName {
    const clip = this.pick(pool, null);
    this.queue = queue;
    this.host.play(clip, keepMood ? { keepMood } : undefined);
    return clip;
  }

  // Foreground and screen on (true) or not (false). Coming back starts the extras' timers afresh.
  setActive(active: boolean, now: number) {
    if (this.active === active) return;
    this.active = active;
    if (active) this.nextAt = this.row ? now + between(this.host.random, this.row.every) : Infinity;
  }

  setContext(ctx: DirectorContext, now: number) {
    const previous = this.ctx;
    this.ctx = ctx;
    if (!previous || previous.mood !== ctx.mood) {
      if (ctx.mood === 'waiting' && this.waitingSince === 0) this.waitingSince = now;
      if (ctx.mood !== 'waiting') this.waitingSince = 0;
      if (ctx.mood === 'napping' || ctx.mood === 'satisfied') {
        this.idleSince = now;
        this.nudges = 0;
      }
    }
  }

  // Any touch: the cat is not ignored, nudging starts over.
  touch(now: number) {
    this.idleSince = now;
    this.nudges = 0;
  }

  event(event: DirectorEvent, now: number) {
    switch (event.type) {
      case 'focusStart':
        this.playNow([...EventClips.focusStart]);
        break;
      case 'focusReset':
        this.playNow([...EventClips.focusReset]);
        break;
      case 'focusEnd':
        this.waitingSince = now;
        this.playNow([...EventClips.focusEnd]);
        break;
      case 'extend': {
        this.extendCount++;
        const pools = EventClips.extend;
        this.playNow([...pools[Math.min(this.extendCount, pools.length) - 1]]);
        break;
      }
      case 'breakStart': {
        const waited = this.extendCount > 0 || (this.waitingSince > 0 && now - this.waitingSince >= LongWait);
        this.extendCount = 0;
        this.waitingSince = 0;
        if (event.long) this.host.burst();
        if (waited) this.playNow(['dtake'], ['bounce']);
        else if (event.long) this.playNow(['purr']);
        else this.playNow([...EventClips.breakStart]);
        break;
      }
      case 'breakEnd':
        this.playNow(['squeeze'], ['yawn']);
        break;
      case 'skipBreak':
        this.playNow([...EventClips.skipBreak]);
        break;
      case 'backToApp':
        // only in the middle of a focus
        if (this.ctx?.phase === 'work') this.playNow(['dtake'], [], true);
        break;
    }
    this.nextAt = this.row ? now + between(this.host.random, this.row.every) : Infinity;
  }

  // A tap on the cat (#103), at most once per PetCooldown. Returns the clip played, or null when ignored.
  pet(now: number): ClipName | null {
    if (!this.active || !this.ctx || now - this.lastPetAt < PetCooldown) return null;
    this.lastPetAt = now;
    this.touch(now);
    const mood = this.ctx.mood;
    if (mood === 'waiting') {
      // "Let's play!" brings the waiting cat back to excited, and its patience starts over.
      this.waitingSince = now;
      this.row = null;
    }
    const clip = this.pick(petClips[mood], null);
    if (mood === 'napping') {
      // a napping cat is startled first, then purrs
      this.host.play('dtake');
      this.queue = [clip];
    } else {
      this.playNow([clip], [], keepsFace(mood));
    }
    this.nextAt = this.row ? now + between(this.host.random, this.row.every) : Infinity;
    return mood === 'napping' ? 'dtake' : clip;
  }

  // Call a few times a second.
  tick(now: number) {
    if (!this.active || !this.ctx) return;

    const idleMs = this.idleSince > 0 ? now - this.idleSince : 0;
    const row = rowFor(this.ctx, {
      waitedMs: this.waitingSince > 0 ? now - this.waitingSince : 0,
      idleMs,
      nudgesUsed: this.nudges,
    });

    if (!this.row || this.row.key !== row.key) {
      this.row = row;
      // The resting loop follows the situation at once, even under a clip that is still playing: when that clip
      // ends the cat is already in the new situation, not in the old one for a moment (#123).
      this.host.setRest(row.rest);
      // a cat that yawns and dozes off plays its one extra as soon as nothing else plays, then stays asleep until touched
      this.onceRow = row.once ? row : null;
      this.nextAt = row.once ? Infinity : now + between(this.host.random, row.every);
    }

    if (this.host.isPlaying()) return;
    if (this.queue.length > 0) {
      this.host.play(this.queue.shift()!);
      return;
    }
    if (this.onceRow) {
      const once = this.onceRow;
      this.onceRow = null;
      this.playExtra(once.pool, now, once);
      return;
    }
    if (now >= this.nextAt && row.pool.length > 0) this.playExtra(row.pool, now, row);
  }

  playExtra(pool: ClipName[], now: number, row: Row) {
    const clip = this.pick(pool, this.lastExtra);
    this.lastExtra = clip;
    if (row.key === 'idle-nudge') this.nudges++;
    this.host.play(clip, row.keepFace ? { keepMood: true } : undefined);
    this.nextAt = row.once ? Infinity : now + between(this.host.random, row.every);
  }
}

