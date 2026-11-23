// The clips of the animated cat (#101 adds the rest). These two are the base layer's own: the cat
// breathing and the cat asleep. Ported from the prototype's ANIMS table (.dev/ux-proposal/faces/cat-rig.js).

import type { ClipDef } from './catRig.ts';

export type ClipName = 'breathe' | 'doze';

const defs: Record<ClipName, ClipDef> = {
  breathe: {
    label: 'Idle breathing',
    mood: 'neutral',
    durationMs: 3600,
    frame: () => ({}),
  },
  doze: {
    label: 'Dozing',
    mood: 'sleepy',
    durationMs: 3600,
    frame: () => ({}),
  },
};

export const clips: Record<ClipName, ClipDef> = defs;
export const clipNames = Object.keys(defs) as ClipName[];
