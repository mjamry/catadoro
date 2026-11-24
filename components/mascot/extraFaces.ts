// Faces that are not part of the traced set in mascotPaths.ts (that file is generated; this one is by hand).
// Built from the animated cat's shapes (.dev/ux-proposal/faces/cat-rig.js), same coordinates as the head.
// No imports, so node can read it in the tests.

// A layer is filled, or a line when `stroke` (the width) is given.
export type ExtraLayer = { id: string; d: string; fill: string; stroke?: number };
export type ExtraFaceName = 'smile';

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;

const EyeL = 29.8;
const EyeR = 70.2;
const EyeY = 41.4;

// A friendly face: wide open eyes looking at you, a small smile.
export const extraFacePaths: Record<ExtraFaceName, ExtraLayer[]> = {
  smile: [
    { id: 'white', d: circle(EyeL, EyeY, 8.6) + circle(EyeR, EyeY, 8.6), fill: '#FFFFFF' },
    { id: 'pupil', d: circle(EyeL, 43.4, 4.6) + circle(EyeR, 43.4, 4.6), fill: '#2A2321' },
    { id: 'shine', d: circle(EyeL + 1.6, 41.9, 1.15) + circle(EyeR + 1.6, 41.9, 1.15), fill: '#FFFFFF' },
    { id: 'ink', d: circle(EyeL, EyeY, 8.6) + circle(EyeR, EyeY, 8.6), fill: '#2A2321', stroke: 1.3 },
    { id: 'ink', d: 'M13,53.2L25,54.9M15,62.6L25,58.6M87,53.2L75,54.9M85,62.6L75,58.6', fill: '#2A2321', stroke: 1 },
    { id: 'ink', d: 'M50,55.6V57.8M44.2,57.6Q47.1,62 50,57.8Q52.9,62 55.8,57.6', fill: '#2A2321', stroke: 1.45 },
    { id: 'nose', d: 'M45,49.7C44.2,48.5 46,48.4 50,48.4C54,48.4 55.8,48.5 55,49.8C54.1,51.8 52,54.6 50,55.7C48,54.6 45.9,51.8 45,49.7Z', fill: '#E0482E' },
  ],
};
