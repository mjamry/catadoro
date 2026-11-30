import type { FaceName } from '../components/mascot/mascotPaths';
import type { Phase } from './cycle';
import type { RigMood } from './catRig';
import type { Language } from './i18n/language';
import { lineForPick, lineMoodOf, type LinePick } from './catLines.ts';

// The cat's mood shows how long it has been ignored (#98):
// fine at the start of a focus, bored in the middle, sad by the end, happy on a break.
// The cat is disappointed, never angry (#99): angry is kept for repeated +5 min (#102).
export type Mood = 'napping' | 'content' | 'bored' | 'fedUp' | 'waiting' | 'playing' | 'playPaused' | 'satisfied';

export type MoodInput = {
  phase: 'idle' | Phase | undefined;
  nextPhase: Phase;
  isPaused: boolean;
  // Elapsed part of the running phase, 0..1.
  progress: number;
  completedFocus: number;
};

export const BoredFrom = 1 / 3;
export const FedUpFrom = 2 / 3;

export const getMood = ({ phase, nextPhase, isPaused, progress, completedFocus }: MoodInput): Mood => {
  if (phase === 'work') {
    // Pausing a focus is still not playing, so the mood keeps following the time spent.
    if (progress >= FedUpFrom) return 'fedUp';
    if (progress >= BoredFrom) return 'bored';
    return 'content';
  }
  if (phase === 'shortBreak' || phase === 'longBreak') {
    return isPaused ? 'playPaused' : 'playing';
  }
  // Idle: a focus just ended and the break has not started yet.
  if (nextPhase !== 'work') return 'waiting';
  // Idle after a break, or before the first focus.
  return completedFocus > 0 ? 'satisfied' : 'napping';
};

export const moodFace: Record<Mood, FaceName> = {
  napping: 'squint',
  content: 'normal',
  bored: 'sad',
  fedUp: 'sad',
  waiting: 'happy',
  playing: 'happy',
  playPaused: 'sad',
  satisfied: 'squint',
};

// The face the animated cat wears for each mood (#100).
export const rigMood: Record<Mood, RigMood> = {
  napping: 'sleepy',
  content: 'content',
  bored: 'sad',
  fedUp: 'sad',
  waiting: 'happy',
  playing: 'happy',
  playPaused: 'sad',
  satisfied: 'drowsy',
};

// What the cat says under the time (first person): a pool per mood in common/i18n/*/catLines.ts (#128, #129).

export type CatLine = { name?: string; line: string };

export const CatNameMaxLength = 20;
export const cleanCatName = (name: string | null | undefined): string => (name ?? '').trim().slice(0, CatNameMaxLength);

// `pick` is the line picked for this mood (useCatLinePick): an index in the mood's pool (0 = its original line)
// or a situational line (#136).
export const getCatLine = (input: MoodInput, catName?: string, language: Language = 'en', pick: number | LinePick = 0): CatLine => {
  const line = lineForPick(language, lineMoodOf(input, getMood(input)), typeof pick === 'number' ? { index: pick } : pick);
  const name = cleanCatName(catName);
  return name ? { name, line } : { line };
};
