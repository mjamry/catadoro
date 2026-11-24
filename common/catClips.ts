// The 18 clips of the animated cat (#101), ported from the prototype's ANIMS table and keyframes
// (.dev/ux-proposal/faces/cat-rig.js and cat-rig.css). A clip is one cycle: phase 0..1 -> what changes.

import { type ClipDef, type ClipFrame, type EarKeys, type Keys, earPoseAt, heartLoop, kf } from './catRig.ts';

export type ClipName =
  | 'blink' | 'breathe' | 'twitch' | 'tilt' | 'sideeye' | 'sigh' | 'tear' | 'droop' | 'yowl'
  | 'shake' | 'sulk' | 'bounce' | 'squeeze' | 'purr' | 'doze' | 'yawn' | 'peek' | 'dtake';

// Shorthand for a keyframe curve that sits at `a` until `from`, eases to `b` by `to`, holds, and eases back to `a`.
const bump = (a: number, b: number, from: number, to: number, holdTo: number, back: number): Keys =>
  [[0, a], [from, a], [to, b], [holdTo, b], [back, a], [1, a]];

// Cosine wave 0..1..0 over one phase: the "ease-in-out infinite alternate" of the prototype.
const tri = (phase: number): number => 0.5 - 0.5 * Math.cos(2 * Math.PI * phase);

// The trembling of a purr or a growl: a fast small wobble.
const tremble = (ms: number, periodMs: number, x: number, y: number, rot = 0): Pick<ClipFrame, 'jigX' | 'jigY' | 'jigRot'> => {
  const s = Math.sin((2 * Math.PI * ms) / periodMs);
  return { jigX: x * s, jigY: -y * s, jigRot: rot * s };
};

// Mouth opening while a cat yowls (the first 900 ms of the grumpy window).
const YOWL_MOUTH_SX: Keys = [[0, 0.6], [0.25, 1.05], [0.6, 1], [1, 1]];
const YOWL_MOUTH_SY: Keys = [[0, 0.3], [0.25, 1.1], [0.6, 0.9], [1, 1]];
const YOWL_MS = 900;

const yowlFrame = (phase: number, ms: number, window: [number, number], durationMs: number, shake: boolean): ClipFrame => {
  if (phase < window[0] || phase >= window[1]) return {};
  const since = ms - window[0] * durationMs;
  const open = Math.min(1, since / YOWL_MS);
  return {
    yowl: true,
    browDy: 1.6,
    mOpenSx: kf(YOWL_MOUTH_SX, open),
    mOpenSy: kf(YOWL_MOUTH_SY, open),
    ...(shake ? tremble(ms, 110, 1.4, 0, 1) : {}),
  };
};

const ears = (keys: EarKeys, phase: number): Pick<ClipFrame, 'ears'> => ({ ears: earPoseAt(keys, phase) });

// Eyes drift sideways with the head: `x`/`y` keyframes for the pupils.
const gaze = (x: Keys, y: Keys | null, phase: number): Pick<ClipFrame, 'pupilX' | 'pupilY'> =>
  ({ pupilX: kf(x, phase), pupilY: y ? kf(y, phase) : 0 });

const defs: Record<ClipName, ClipDef> = {
  blink: {
    label: 'Blink & glance',
    mood: 'neutral',
    keepMood: true,
    durationMs: 5000,
    frame: p => gaze([[0, 0], [0.28, 0], [0.34, -3], [0.52, -3], [0.58, 3], [0.78, 3], [0.84, 0], [1, 0]], [[0, 0], [0.58, 0], [0.64, 0.4], [0.78, 0.4], [0.84, 0], [1, 0]], p),
  },
  breathe: {
    label: 'Idle breathing',
    mood: 'neutral',
    keepMood: true,
    durationMs: 3600,
    frame: () => ({}),
  },
  twitch: {
    label: 'Ear twitch',
    mood: 'neutral',
    keepMood: true,
    durationMs: 4200,
    frame: p => ears([[0, 'rest'], [0.3, 'rest'], [0.335, 'twL'], [0.37, 'rest'], [0.405, 'twL'], [0.45, 'rest'], [0.7, 'rest'], [0.735, 'twR'], [0.79, 'rest'], [1, 'rest']], p),
  },
  tilt: {
    label: 'Curious tilt',
    mood: 'content',
    durationMs: 4400,
    frame: p => ({
      rigRot: kf([[0, 0], [0.08, 0], [0.22, -11], [0.45, -11], [0.6, 9], [0.84, 9], [1, 0]], p),
      ...gaze([[0, 0], [0.08, 0], [0.22, -2.4], [0.45, -2.4], [0.6, 2.4], [0.84, 2.4], [1, 0]], [[0, 0], [0.08, 0], [0.22, -0.6], [0.45, -0.6], [0.6, -0.6], [0.84, -0.6], [1, 0]], p),
    }),
  },
  sideeye: {
    label: 'Judgy side-eye',
    mood: 'neutral',
    keepMood: true,
    durationMs: 6000,
    frame: p => ({
      ...gaze(bump(0, 3.3, 0.14, 0.24, 0.84, 0.94), bump(0, 0.6, 0.14, 0.24, 0.84, 0.94), p),
      lidDy: kf(bump(0, 2.8, 0.14, 0.24, 0.84, 0.94), p),
    }),
  },
  sigh: {
    label: 'Sigh',
    mood: 'neutral',
    keepMood: true,
    durationMs: 5000,
    frame: p => ({
      lidDy: kf([[0, 0], [0.15, 0], [0.35, 3.4], [0.7, 3.4], [0.9, 0], [1, 0]], p),
      rigY: kf([[0, 0], [0.15, 0], [0.25, -1.5], [0.45, 3], [0.7, 3], [0.9, 0], [1, 0]], p),
      rigSx: kf([[0, 1], [0.15, 1], [0.25, 1.01], [0.45, 1.01], [0.7, 1.01], [0.9, 1], [1, 1]], p),
      rigSy: kf([[0, 1], [0.15, 1], [0.25, 1.03], [0.45, 0.97], [0.7, 0.97], [0.9, 1], [1, 1]], p),
      pupilY: kf([[0, 0], [0.15, 0], [0.35, 1.5], [0.7, 1.5], [0.9, 0], [1, 0]], p),
      ...ears([[0, 'rest'], [0.15, 'rest'], [0.25, 'perk'], [0.45, 'droop'], [0.7, 'droop'], [0.9, 'rest'], [1, 'rest']], p),
    }),
  },
  tear: {
    label: 'Sad tear',
    mood: 'sad',
    durationMs: 3200,
    frame: p => ({
      tear: {
        o: kf([[0, 0], [0.25, 1], [0.65, 1], [0.85, 0], [1, 0]], p),
        x: 0,
        y: kf([[0, 0], [0.25, 0], [0.65, 8], [0.85, 12], [1, 12]], p),
        s: kf([[0, 0.3], [0.25, 1], [1, 1]], p),
      },
    }),
  },
  droop: {
    label: 'Droop',
    mood: 'sad',
    durationMs: 5000,
    frame: p => ({
      rigY: kf([[0, 0], [0.5, 3], [1, 0]], p),
      rigRot: kf([[0, 0], [0.5, -4], [1, 0]], p),
      ...ears([[0, 'droop'], [0.5, 'droop2'], [1, 'droop']], p),
    }),
  },
  yowl: {
    label: 'Grumpy → yowl',
    mood: 'angry',
    durationMs: 3500,
    frame: (p, ms) => yowlFrame(p, ms, [0.6, 0.85], 3500, true),
  },
  shake: {
    label: 'Ears back + shake',
    mood: 'angry',
    durationMs: 3000,
    frame: (p, ms) => ({
      ...ears([[0, 'rest'], [0.48, 'rest'], [0.55, 'back'], [0.86, 'back'], [0.96, 'rest'], [1, 'rest']], p),
      ...yowlFrame(p, ms, [0.53, 0.86], 3000, true),
    }),
  },
  sulk: {
    label: 'Sulk (turns away)',
    mood: 'sulk',
    durationMs: 5000,
    frame: p => ({
      // the face slides to one side and the chin goes up: a fake three-quarter turn
      faceX: kf(bump(0, -7, 0.12, 0.24, 0.8, 0.92), p),
      faceY: kf(bump(0, -1.5, 0.12, 0.24, 0.8, 0.92), p),
      faceSx: kf(bump(1, 0.92, 0.12, 0.24, 0.8, 0.92), p),
      rigRot: kf(bump(0, -7, 0.12, 0.24, 0.8, 0.92), p),
      rigY: kf(bump(0, -1, 0.12, 0.24, 0.8, 0.92), p),
      ...ears([[0, 'rest'], [0.12, 'rest'], [0.24, 'sulk'], [0.8, 'sulk'], [0.92, 'rest'], [1, 'rest']], p),
    }),
  },
  bounce: {
    label: 'Excited bounce',
    mood: 'happy',
    durationMs: 1500,
    frame: p => ({
      popY: kf([[0, 0], [0.18, -14], [0.34, -16], [0.52, 0], [1, 0]], p),
      popSx: kf([[0, 1.07], [0.18, 0.95], [0.34, 1], [0.52, 1.09], [0.64, 0.98], [0.76, 1], [1, 1]], p),
      popSy: kf([[0, 0.92], [0.18, 1.07], [0.34, 1], [0.52, 0.9], [0.64, 1.03], [0.76, 1], [1, 1]], p),
      ...ears([[0, 'rest'], [0.18, 'up'], [0.4, 'up'], [0.55, 'relax'], [0.76, 'rest'], [1, 'rest']], p),
    }),
  },
  squeeze: {
    label: 'Happy squeeze',
    mood: 'happy',
    durationMs: 1800,
    frame: p => {
      const t = tri(p);
      return {
        squintSx: 1 + 0.12 * t,
        squintSy: 1 - 0.22 * t,
        mSmileSx: 1 + 0.12 * t,
        mSmileSy: 1 + 0.18 * t,
        blush: 0.55 + 0.45 * t,
      };
    },
  },
  purr: {
    label: 'Purr',
    mood: 'happy',
    durationMs: 2400,
    frame: (p, ms) => ({
      ...tremble(ms, 130, 0.35, 0.2),
      rigRot: -3 + 6 * tri(p),
      hearts: heartLoop(ms),
    }),
  },
  doze: {
    label: 'Dozing',
    mood: 'sleepy',
    durationMs: 3600,
    frame: () => ({}),
  },
  yawn: {
    label: 'Yawn',
    mood: 'drowsy',
    durationMs: 5000,
    frame: p => ({
      mOpen: kf([[0, 0], [0.28, 0], [0.36, 1], [0.5, 1], [0.58, 1], [0.68, 1], [0.72, 0], [1, 0]], p),
      mOpenSx: kf([[0, 0.3], [0.28, 0.3], [0.36, 0.8], [0.5, 1.15], [0.58, 1.15], [0.68, 0.5], [0.72, 0.3], [1, 0.3]], p),
      mOpenSy: kf([[0, 0.2], [0.28, 0.2], [0.36, 0.7], [0.5, 1.35], [0.58, 1.35], [0.68, 0.3], [0.72, 0.2], [1, 0.2]], p),
      mO: kf([[0, 1], [0.28, 1], [0.34, 0], [0.7, 0], [0.74, 1], [1, 1]], p),
      breathSx: kf([[0, 1], [0.3, 1], [0.5, 0.98], [0.58, 0.98], [0.7, 1], [1, 1]], p),
      breathSy: kf([[0, 1], [0.3, 1], [0.5, 1.06], [0.58, 1.06], [0.7, 1], [1, 1]], p),
    }),
  },
  peek: {
    label: 'Peek-a-boo',
    mood: 'content',
    durationMs: 6000,
    frame: p => ({
      // rises from below the picture, looks left and right, ducks away again
      rigY: kf([[0, 96], [0.12, 34], [0.22, 34], [0.3, 22], [0.58, 22], [0.7, 22], [0.8, 96], [1, 96]], p),
      rigRot: kf([[0, 0], [0.58, 0], [0.64, 6], [0.7, 0], [1, 0]], p),
      pupilX: kf([[0, 0], [0.22, 0], [0.28, -3], [0.4, -3], [0.46, 3], [0.56, 3], [0.62, 0], [1, 0]], p),
    }),
  },
  dtake: {
    label: 'Double-take',
    mood: 'neutral',
    keepMood: true,
    durationMs: 4000,
    frame: p => ({
      pupilX: kf([[0, 3], [0.3, 3], [0.36, 0], [0.85, 0], [0.95, 3], [1, 3]], p),
      pupilY: kf([[0, 0.5], [0.3, 0.5], [0.36, 0], [0.85, 0], [0.95, 0.5], [1, 0.5]], p),
      lidDy: kf([[0, 1.5], [0.3, 1.5], [0.38, -5.5], [0.8, -5.5], [0.92, 1.5], [1, 1.5]], p),
      popY: kf([[0, 0], [0.3, 0], [0.35, -5], [0.42, 0], [1, 0]], p),
      popSx: kf([[0, 1], [0.3, 1], [0.35, 0.96], [0.42, 1.04], [0.5, 1], [1, 1]], p),
      popSy: kf([[0, 1], [0.3, 1], [0.35, 1.05], [0.42, 0.96], [0.5, 1], [1, 1]], p),
      ...ears([[0, 'rest'], [0.3, 'rest'], [0.36, 'up'], [0.8, 'up'], [0.92, 'rest'], [1, 'rest']], p),
    }),
  },
};

export const clips: Record<ClipName, ClipDef> = defs;
export const clipNames = Object.keys(defs) as ClipName[];
