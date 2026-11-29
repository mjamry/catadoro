import type { FaceName } from '../components/mascot/mascotPaths';
import type { Phase } from './cycle';
import type { RigMood } from './catRig';
import type { Language } from './i18n/language';
import { dictionaries, type TextKey } from './i18n/dictionaries.ts';
import { translate } from './i18n/translate.ts';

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

// What the cat says under the time (first person); the texts are in common/i18n/*/timer.ts (#129).
const lineKeys: Record<Mood, TextKey> = {
  napping: 'cat.line.napping',
  content: 'cat.line.content',
  bored: 'cat.line.bored',
  fedUp: 'cat.line.fedUp',
  waiting: 'cat.line.waiting',
  playing: 'cat.line.playing',
  playPaused: 'cat.line.playPaused',
  satisfied: 'cat.line.satisfied',
};

const pausedFocusKey: TextKey = 'cat.line.pausedFocus';

export type CatLine = { name?: string; line: string };

export const CatNameMaxLength = 20;
export const cleanCatName = (name: string | null | undefined): string => (name ?? '').trim().slice(0, CatNameMaxLength);

export const getCatLine = (input: MoodInput, catName?: string, language: Language = 'en'): CatLine => {
  const mood = getMood(input);
  const key = input.phase === 'work' && input.isPaused ? pausedFocusKey : lineKeys[mood];
  const line = translate(dictionaries[language][key], language);
  const name = cleanCatName(catName);
  return name ? { name, line } : { line };
};
