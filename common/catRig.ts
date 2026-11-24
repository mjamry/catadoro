// The animated cat's rig (#100): every moving part of the cat is one number in RigParams, and CatRig
// turns "mood + the clip that plays now + time" into those numbers. Pure and deterministic (time and
// randomness come in as arguments), so it is unit tested; the Skia drawing is in components/mascot.
//
// Ported from the prototype .dev/ux-proposal/faces/cat-rig.js and cat-rig.css.

import { earsPath, headPath, outlinePath } from '../components/mascot/mascotPaths.ts';

// ---------------------------------------------------------------- easing and keyframes

export const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

// CSS-like keyframes: [phase 0..1, value] pairs, eased between neighbours, flat outside.
export type Keys = [number, number][];

export const kf = (keys: Keys, phase: number): number => {
  if (phase <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (phase >= t0 && phase <= t1) return t1 > t0 ? v0 + (v1 - v0) * smooth((phase - t0) / (t1 - t0)) : v1;
  }
  return keys[keys.length - 1][1];
};

// ---------------------------------------------------------------- ears

export type EarPose = { l: number; r: number; ls: number; rs: number };

export const POSES = {
  rest: { l: 0, r: 0, ls: 1, rs: 1 },
  perk: { l: 5, r: -5, ls: 1.05, rs: 1.05 },
  twL: { l: -18, r: 0, ls: 0.92, rs: 1 },
  twR: { l: 0, r: 18, ls: 1, rs: 0.92 },
  back: { l: -40, r: 40, ls: 0.8, rs: 0.8 },
  droop: { l: -24, r: 24, ls: 0.9, rs: 0.9 },
  droop2: { l: -31, r: 31, ls: 0.87, rs: 0.87 },
  relax: { l: -8, r: 8, ls: 0.96, rs: 0.96 },
  up: { l: 9, r: -9, ls: 1.1, rs: 1.1 },
  sulk: { l: 6, r: 26, ls: 1, rs: 0.86 },
} satisfies Record<string, EarPose>;

export type PoseName = keyof typeof POSES;

const lerpPose = (a: EarPose, b: EarPose, t: number): EarPose => ({
  l: a.l + (b.l - a.l) * t,
  r: a.r + (b.r - a.r) * t,
  ls: a.ls + (b.ls - a.ls) * t,
  rs: a.rs + (b.rs - a.rs) * t,
});

// Ear keyframes: [phase, pose name] pairs, eased between neighbours.
export type EarKeys = [number, PoseName][];

export const earPoseAt = (keys: EarKeys, phase: number): EarPose => {
  if (phase <= keys[0][0]) return POSES[keys[0][1]];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i];
    const [t1, b] = keys[i + 1];
    if (phase >= t0 && phase <= t1) return lerpPose(POSES[a], POSES[b], t1 > t0 ? smooth((phase - t0) / (t1 - t0)) : 0);
  }
  return POSES[keys[keys.length - 1][1]];
};

// An ear is the part of the head beyond the line A-B; it rotates and stretches about the middle of that
// line, fading in over 6 units so the head and the outline stay one closed shape.
type Pt = [number, number];
const EAR_DEFS = [
  { A: [4.4, 34] as Pt, B: [30, 11] as Pt, T: [3, 1] as Pt },
  { A: [70, 11] as Pt, B: [96, 34] as Pt, T: [97, 1] as Pt },
].map(e => {
  const dx = e.B[0] - e.A[0];
  const dy = e.B[1] - e.A[1];
  const length = Math.hypot(dx, dy);
  let n: Pt = [-dy / length, dx / length];
  if ((e.T[0] - e.A[0]) * n[0] + (e.T[1] - e.A[1]) * n[1] < 0) n = [-n[0], -n[1]];
  return { ...e, n, P: [(e.A[0] + e.B[0]) / 2, (e.A[1] + e.B[1]) / 2] as Pt };
});

export const warpPoint = (x: number, y: number, pose: EarPose): Pt => {
  const angles = [pose.l, pose.r];
  const scales = [pose.ls, pose.rs];
  for (let i = 0; i < 2; i++) {
    const e = EAR_DEFS[i];
    const d = (x - e.A[0]) * e.n[0] + (y - e.A[1]) * e.n[1];
    if (d <= 0) continue;
    const w = smooth(d / 6);
    let px = x - e.P[0];
    let py = y - e.P[1];
    const along = px * e.n[0] + py * e.n[1];
    const k = (scales[i] - 1) * w;
    px += e.n[0] * along * k;
    py += e.n[1] * along * k;
    const a = (angles[i] * w * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [e.P[0] + px * c - py * s, e.P[1] + px * s + py * c];
  }
  return [x, y];
};

// Path data split into text and "x,y" points, so a pose can be applied by moving the points.
const template = (d: string): (string | Pt)[] =>
  d.split(/(-?\d*\.?\d+,-?\d*\.?\d+)/).map((part, i) => (i % 2 ? (part.split(',').map(Number) as Pt) : part));
const HEAD_TEMPLATE = template(headPath);
const EARS_TEMPLATE = template(earsPath);
const OUTLINE_TEMPLATE = template(outlinePath);

const apply = (t: (string | Pt)[], pose: EarPose): string => {
  let s = '';
  for (const part of t) {
    if (typeof part === 'string') s += part;
    else {
      const q = warpPoint(part[0], part[1], pose);
      s += `${q[0].toFixed(2)},${q[1].toFixed(2)}`;
    }
  }
  return s;
};

export const isRestPose = (p: EarPose): boolean => Math.abs(p.l) < 0.05 && Math.abs(p.r) < 0.05 && Math.abs(p.ls - 1) < 0.001 && Math.abs(p.rs - 1) < 0.001;

// Head, inner ears and the outline (the progress ring runs along it, from the top centre) for a pose.
export type EarPaths = { head: string; ears: string; outline: string };
const RestPaths: EarPaths = { head: headPath, ears: earsPath, outline: outlinePath };

export const earPaths = (pose: EarPose): EarPaths =>
  isRestPose(pose)
    ? RestPaths
    : { head: apply(HEAD_TEMPLATE, pose), ears: apply(EARS_TEMPLATE, pose), outline: apply(OUTLINE_TEMPLATE, pose) };

// ---------------------------------------------------------------- moods

// The mood is a dial of weights: which eyes and which mouth show, how the eyelids sit, how the ears hang.
export type RigMood = 'neutral' | 'content' | 'sad' | 'angry' | 'happy' | 'sleepy' | 'drowsy' | 'sulk';

export type FaceDial = {
  eyesOpen: number;
  eyesSquint: number;
  eyesClosed: number;
  mNeutral: number;
  mSmile: number;
  mFrown: number;
  mO: number;
  mOpen: number;
  brows: number;
  blush: number;
  // sleeping z's
  zz: number;
  // eyelid: how far it is pulled down (+) or up (-), and the angle of each lid
  lidDy: number;
  lidAngleL: number;
  lidAngleR: number;
};

const dial = (p: Partial<FaceDial>): FaceDial => ({
  eyesOpen: 0, eyesSquint: 0, eyesClosed: 0, mNeutral: 0, mSmile: 0, mFrown: 0, mO: 0, mOpen: 0,
  brows: 0, blush: 0, zz: 0, lidDy: 0, lidAngleL: 0, lidAngleR: 0, ...p,
});

export const MOODS: Record<RigMood, { face: FaceDial; ears: PoseName }> = {
  neutral: { face: dial({ eyesOpen: 1, mNeutral: 1 }), ears: 'rest' },
  content: { face: dial({ eyesOpen: 1, mSmile: 1, lidDy: -3.4 }), ears: 'perk' },
  sad: { face: dial({ eyesOpen: 1, mFrown: 1, lidDy: -0.8, lidAngleL: -15, lidAngleR: 15 }), ears: 'droop' },
  angry: { face: dial({ eyesOpen: 1, mFrown: 1, brows: 1, lidDy: 1.6, lidAngleL: 16, lidAngleR: -16 }), ears: 'rest' },
  happy: { face: dial({ eyesSquint: 1, mSmile: 1, blush: 1 }), ears: 'relax' },
  sleepy: { face: dial({ eyesClosed: 1, mO: 1, zz: 1 }), ears: 'relax' },
  drowsy: { face: dial({ eyesClosed: 1, mO: 1 }), ears: 'relax' },
  sulk: { face: dial({ eyesClosed: 1, mFrown: 1 }), ears: 'rest' },
};

// A small effect that rises and fades: tear, z, heart.
export type Fx = { o: number; x: number; y: number; s: number };
const noFx = (): Fx => ({ o: 0, x: 0, y: 0, s: 1 });

export type RigParams = FaceDial & {
  // eyes
  blink: number; // 0 open .. 1 shut
  pupilX: number;
  pupilY: number;
  squintSx: number;
  squintSy: number;
  // mouth
  mOpenSx: number;
  mOpenSy: number;
  mSmileSx: number;
  mSmileSy: number;
  browDy: number;
  // ears
  earL: number;
  earR: number;
  earLs: number;
  earRs: number;
  // body, from the outside in: rig (turns the head), pop (hops), breath (stretches), jig (trembles); about (50, 85)
  rigX: number;
  rigY: number;
  rigRot: number;
  rigSx: number;
  rigSy: number;
  popY: number;
  popSx: number;
  popSy: number;
  breathSx: number;
  breathSy: number;
  jigX: number;
  jigY: number;
  jigRot: number;
  // the face turns away (sulk), about (50, 50)
  faceX: number;
  faceY: number;
  faceSx: number;
  tear: Fx;
  zzs: Fx[];
  hearts: Fx[];
  burst: Fx[];
};

export const restParams = (): RigParams => ({
  ...MOODS.neutral.face,
  blink: 0, pupilX: 0, pupilY: 0, squintSx: 1, squintSy: 1,
  mOpenSx: 1, mOpenSy: 1, mSmileSx: 1, mSmileSy: 1, browDy: 0,
  earL: 0, earR: 0, earLs: 1, earRs: 1,
  rigX: 0, rigY: 0, rigRot: 0, rigSx: 1, rigSy: 1,
  popY: 0, popSx: 1, popSy: 1, breathSx: 1, breathSy: 1,
  jigX: 0, jigY: 0, jigRot: 0,
  faceX: 0, faceY: 0, faceSx: 1,
  tear: noFx(),
  zzs: [noFx(), noFx(), noFx()],
  hearts: [noFx(), noFx(), noFx()],
  burst: Array.from({ length: BurstHearts }, noFx),
});

// ---------------------------------------------------------------- clips

// What a clip changes this frame. Fields given here replace the cat's own value for the frame.
export type ClipFrame = Partial<Omit<RigParams, keyof EarPose | 'earL' | 'earR' | 'earLs' | 'earRs'>> & {
  ears?: EarPose;
  // Grumpy: eyes squeeze shut, mouth opens (angry mood only)
  yowl?: boolean;
};

export type ClipDef = {
  label: string;
  // The face the cat wears while the clip plays.
  mood: RigMood;
  // Plays on the face the cat already wears when that face has open eyes: a glance or a sigh must not turn a smile
  // or a sad look into the flat neutral one (#123). Only a cat with its eyes shut takes this face.
  keepMood?: boolean;
  // One cycle, in milliseconds.
  durationMs: number;
  // phase 0..1 within the cycle; elapsed ms since the clip started (for fast wobbles)
  frame: (phase: number, elapsedMs: number) => ClipFrame;
};

// ---------------------------------------------------------------- effects

export const BurstHearts = 6;
export const HeartAnimMs = 2400;
const HEART_O: Keys = [[0, 0], [0.2, 1], [1, 0]];
const HEART_Y: Keys = [[0, 0], [0.2, -4], [1, -20]];
const HEART_X: Keys = [[0, 0], [0.2, 0], [1, 4]];
const HEART_S: Keys = [[0, 0.4], [0.2, 1], [1, 0.9]];

const heartAt = (phase: number): Fx => ({ o: kf(HEART_O, phase), x: kf(HEART_X, phase), y: kf(HEART_Y, phase), s: kf(HEART_S, phase) });

// Three hearts rising one after another, 0.8 s apart.
export const heartLoop = (ms: number): Fx[] =>
  [0, 800, 1600].map(delay => heartAt((((ms - delay) % HeartAnimMs) + HeartAnimMs) % HeartAnimMs / HeartAnimMs));

export const BurstMs = 1400;
// One burst of hearts (a long break starts), 0 to BurstMs after it was set off.
export const heartBurst = (ms: number): Fx[] =>
  Array.from({ length: BurstHearts }, (_, i) => {
    const phase = Math.min(1, Math.max(0, (ms - i * 90) / BurstMs));
    const h = heartAt(phase);
    return { ...h, x: h.x + (i - (BurstHearts - 1) / 2) * 8, y: h.y - (i % 2) * 5 };
  });

const ZZ_MS = 3000;
const ZZ_O: Keys = [[0, 0], [0.2, 1], [1, 0]];
// The z's of a sleeping cat: three, a second apart, each floating up and to the right.
export const zzFrames = (ms: number): Fx[] =>
  [0, 1000, 2000].map(delay => {
    const phase = (((ms - delay) % ZZ_MS) + ZZ_MS) % ZZ_MS / ZZ_MS;
    return { o: kf(ZZ_O, phase), x: 9 * phase, y: -16 * phase, s: 0.6 + 0.6 * phase };
  });

// ---------------------------------------------------------------- the rig

const BLINK_MS = 200;
const BLINK_KEYS: Keys = [[0, 0], [0.4, 1], [0.6, 1], [1, 0]];
const BREATH_MS = 3600;
// How quickly the face follows a new mood (the prototype faded in 160 ms).
const FACE_TAU = 70;
const LID_TAU = 140;
const EAR_TAU = 140;

// keepMood: the clip plays on the face the cat already wears (a sigh while bored stays sad), as long as that
// face has its eyes open. Without it the clip brings its own face (#123).
export type PlayOptions = { loop?: boolean; keepMood?: boolean };

type Playing = { name: string; def: ClipDef; start: number; loop: boolean; keepMood: boolean };

const EyesOpenMoods: RigMood[] = ['neutral', 'content', 'sad', 'angry'];

// (No parameter properties or modifiers: the node test runner only strips types.)
export class CatRig {
  mood: RigMood = 'neutral';
  rest: Playing | null = null;
  current: Playing | null = null;
  face: FaceDial = { ...MOODS.neutral.face };
  ears: EarPose = { ...POSES.rest };
  last: number | null = null;
  nextBlink: number;
  blinks: number[] = [];
  burstAt: number | null = null;
  clips: Record<string, ClipDef>;
  random: () => number;
  // Reduced motion (#100): the face still changes, nothing moves.
  reduceMotion = false;
  onClipEnd?: (name: string) => void;

  constructor(clips: Record<string, ClipDef>, random: () => number = Math.random) {
    this.clips = clips;
    this.random = random;
    this.nextBlink = 1800 + random() * 3800;
  }

  // The cat's own mood, from the session (what it wears when no clip says otherwise).
  setMood(mood: RigMood) {
    this.mood = mood;
  }

  // A clip that loops whenever nothing else plays.
  setRest(name: string | null, now: number) {
    if (!name) {
      this.rest = null;
      return;
    }
    if (this.rest?.name === name) return;
    this.rest = { name, def: this.clips[name], start: now, loop: true, keepMood: false };
  }

  // Plays a clip now, cleanly replacing the one that plays; back to the rest clip or the mood when it ends.
  play(name: string, now: number, options: PlayOptions = {}) {
    const def = this.clips[name];
    if (!def) return;
    this.current = { name, def, start: now, loop: options.loop === true, keepMood: options.keepMood === true };
  }

  stop() {
    this.current = null;
  }

  burst(now: number) {
    this.burstAt = now;
  }

  get playing(): string | null {
    return this.current?.name ?? null;
  }

  get moodNow(): RigMood {
    return this.moodOf(this.current ?? this.rest);
  }

  moodOf(active: Playing | null): RigMood {
    if (!active) return this.mood;
    if ((active.keepMood || active.def.keepMood) && EyesOpenMoods.includes(this.mood)) return this.mood;
    return active.def.mood ?? this.mood;
  }

  update(now: number): RigParams {
    // The very first frame shows the cat's mood at once: no glare on the way to a sleepy face (#123).
    const first = this.last === null;
    const dt = first ? 0 : Math.min(100, Math.max(0, now - this.last!));
    this.last = now;

    if (this.current && !this.current.loop && now - this.current.start >= this.current.def.durationMs) {
      const finished = this.current.name;
      this.current = null;
      this.onClipEnd?.(finished);
    }
    const active = this.current ?? this.rest;
    const moodName = this.moodOf(active);
    const target = MOODS[moodName];

    // face and ears ease toward the mood
    const f = this.face;
    const kFace = 1 - Math.exp(-dt / FACE_TAU);
    const kLid = 1 - Math.exp(-dt / LID_TAU);
    const kEar = 1 - Math.exp(-dt / EAR_TAU);
    for (const key of Object.keys(target.face) as (keyof FaceDial)[]) {
      const isLid = key === 'lidDy' || key === 'lidAngleL' || key === 'lidAngleR';
      f[key] += (target.face[key] - f[key]) * (this.reduceMotion || first ? 1 : isLid ? kLid : kFace);
    }
    const earTarget = POSES[target.ears];
    this.ears = this.reduceMotion || first ? { ...earTarget } : lerpPose(this.ears, earTarget, kEar);

    const params: RigParams = { ...restParams(), ...f };

    // base layer: breathing and blinking, always
    if (!this.reduceMotion) {
      const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * now) / BREATH_MS);
      params.breathSx = 1 + 0.012 * breath;
      params.breathSy = 1 + 0.03 * breath;
      params.blink = this.blinkAmount(now, f.eyesOpen);
    }

    // the clip
    let frame: ClipFrame = {};
    if (active && !this.reduceMotion) {
      const elapsed = now - active.start;
      const phase = active.loop ? (elapsed % active.def.durationMs) / active.def.durationMs : Math.min(1, elapsed / active.def.durationMs);
      frame = active.def.frame(phase, elapsed);
    }
    const { ears, yowl, ...direct } = frame;
    Object.assign(params, direct);
    if (ears) this.ears = { ...ears };
    if (yowl && moodName === 'angry') {
      params.eyesOpen = 0;
      params.eyesSquint = 1;
      params.mFrown = 0;
      params.mOpen = 1;
      params.blink = 0;
    }
    params.earL = this.ears.l;
    params.earR = this.ears.r;
    params.earLs = this.ears.ls;
    params.earRs = this.ears.rs;

    // sleeping z's follow the mood, hearts and tear come from clips
    if (f.zz > 0.01 && !this.reduceMotion) {
      params.zzs = zzFrames(now).map(z => ({ ...z, o: z.o * f.zz }));
    }
    if (this.burstAt !== null && !this.reduceMotion) {
      const since = now - this.burstAt;
      if (since > BurstMs + BurstHearts * 90) this.burstAt = null;
      else params.burst = heartBurst(since);
    }
    return params;
  }

  // 1 while the lids are shut during a blink. Random every 1.8 to 5.6 s, now and then twice in a row;
  // only while the eyes are open.
  blinkAmount(now: number, eyesOpen: number): number {
    if (now >= this.nextBlink) {
      if (eyesOpen > 0.5) {
        this.blinks.push(now);
        if (this.random() < 0.25) this.blinks.push(now + 300);
      }
      this.nextBlink = now + 1800 + this.random() * 3800;
    }
    this.blinks = this.blinks.filter(start => now - start < BLINK_MS);
    let amount = 0;
    for (const start of this.blinks) {
      if (now >= start) amount = Math.max(amount, kf(BLINK_KEYS, (now - start) / BLINK_MS));
    }
    return amount;
  }
}
