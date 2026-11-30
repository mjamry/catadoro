// More cat lines (#128): a pool per mood, picked at random when the mood changes, never on a re-render,
// and not one of the last few lines of that mood. Pure, so the rules are unit tested.
import type { Mood, MoodInput } from './mood.ts';
import type { Language } from './i18n/language';
import { catLinesEn } from './i18n/en/catLines.ts';
import { catLinesPl } from './i18n/pl/catLines.ts';
import { situationLinesEn } from './i18n/en/situationLines.ts';
import { situationLinesPl } from './i18n/pl/situationLines.ts';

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

// Situational lines (#136, FT-17.6): now and then a line that fits the moment replaces the mood line.
export type Situation = 'morning' | 'evening' | 'firstFocus' | 'afterExtend' | 'streak';
export const Situations: Situation[] = ['morning', 'evening', 'firstFocus', 'afterExtend', 'streak'];

export type LineContext = {
  // Local hour, 0–23.
  hour: number;
  // Completed focus sessions today (from the history).
  focusToday: number;
  // "+5 min" was the last thing that happened in the session.
  extended: boolean;
  // Days in a row with a completed focus.
  streakDays: number;
};

// Which moods a situation's lines suit: morning lines don't fit a sad cat, "+5 min" lines need a running phase.
const SituationMoods: Record<Situation, LineMood[]> = {
  morning: ['napping', 'content', 'satisfied'],
  evening: ['napping', 'content', 'satisfied', 'playing'],
  firstFocus: ['content'],
  afterExtend: ['content', 'bored', 'fedUp', 'playing'],
  streak: ['napping', 'satisfied', 'waiting'],
};

export const StreakFrom = 3;
// How often a fitting situation takes over the line.
export const SituationChance = 0.35;

const holds = (situation: Situation, context: LineContext): boolean => {
  switch (situation) {
    case 'morning': return context.hour >= 5 && context.hour < 10;
    case 'evening': return context.hour >= 21 || context.hour < 4;
    case 'firstFocus': return context.focusToday === 0;
    case 'afterExtend': return context.extended;
    case 'streak': return context.streakDays >= StreakFrom;
  }
};

export const situationsFor = (context: LineContext, mood: LineMood): Situation[] =>
  Situations.filter(situation => SituationMoods[situation].includes(mood) && holds(situation, context));

const situationLines: Record<Language, Record<Situation, readonly string[]>> = { en: situationLinesEn, pl: situationLinesPl };

export const situationPoolSize = (situation: Situation) => situationLinesEn[situation].length;

// What was picked: a line from the mood's pool, or from a situation's pool.
export type LinePick = { situation?: Situation; index: number };
export type LinePoolKey = LineMood | Situation;

export const pickLine = (
  mood: LineMood,
  context: LineContext,
  recentFor: (key: LinePoolKey) => readonly number[],
  random: () => number = Math.random,
): LinePick => {
  const situations = situationsFor(context, mood);
  if (situations.length > 0 && random() < SituationChance) {
    const situation = situations[Math.min(situations.length - 1, Math.floor(random() * situations.length))];
    return { situation, index: pickLineIndex(situationPoolSize(situation), recentFor(situation), random) };
  }
  return { index: pickLineIndex(poolSize(mood), recentFor(mood), random) };
};

export const pickPoolKey = (mood: LineMood, pick: LinePick): LinePoolKey => pick.situation ?? mood;
export const pickPoolSize = (mood: LineMood, pick: LinePick) => (pick.situation ? situationPoolSize(pick.situation) : poolSize(mood));

export const lineForPick = (language: Language, mood: LineMood, pick: LinePick): string => {
  if (!pick.situation) return lineAt(language, mood, pick.index);
  const pool = situationLines[language][pick.situation];
  return pool[((pick.index % pool.length) + pool.length) % pool.length];
};
