// More cat lines (#128): a pool per mood, picked at random when the mood changes, never on a re-render,
// and not one of the last few lines of that mood. Pure, so the rules are unit tested.
import type { Mood, MoodInput } from './mood.ts';
import type { Language } from './i18n/language';
import { catLinesEn } from './i18n/en/catLines.ts';
import { catLinesPl } from './i18n/pl/catLines.ts';

// "Focus paused" has its own pool; it replaces the mood line while a focus is paused.
export type LineMood = Mood | 'pausedFocus';

export const LineMoods: LineMood[] = ['napping', 'content', 'bored', 'fedUp', 'waiting', 'playing', 'playPaused', 'satisfied', 'pausedFocus'];

export const catLines: Record<Language, Record<LineMood, readonly string[]>> = { en: catLinesEn, pl: catLinesPl };

export const lineMoodOf = (input: MoodInput, mood: Mood): LineMood =>
  input.phase === 'work' && input.isPaused ? 'pausedFocus' : mood;

export const poolSize = (mood: LineMood) => catLinesEn[mood].length;

// Big pools skip the last 3 lines, small ones the last 2.
export const recentToSkip = (size: number) => (size >= 10 ? 3 : size >= 4 ? 2 : 0);

export const pickLineIndex = (size: number, recent: readonly number[], random: () => number = Math.random): number => {
  if (size <= 1) return 0;
  const all = Array.from({ length: size }, (_, i) => i);
  const skip = new Set(recent.slice(-recentToSkip(size)));
  const options = all.filter(i => !skip.has(i));
  const pool = options.length > 0 ? options : all;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
};

// The recent list after showing `index`, kept as long as the skip window.
export const rememberLine = (recent: readonly number[], index: number, size: number): number[] =>
  [...recent.filter(i => i !== index), index].slice(-Math.max(1, recentToSkip(size)));

export const lineAt = (language: Language, mood: LineMood, index: number): string => {
  const pool = catLines[language][mood];
  return pool[((index % pool.length) + pool.length) % pool.length];
};
