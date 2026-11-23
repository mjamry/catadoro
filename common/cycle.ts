// Pomodoro cycle rules (#76). Pure functions so they can be unit tested without React Native.
//
// A cycle is N focus sessions (default 4): focus -> short break -> ... -> focus N -> long break.
// `completedFocus` counts finished focus sessions in the current cycle (0..N).

export type Phase = 'work' | 'shortBreak' | 'longBreak';

export type CycleState = {
  completedFocus: number;
  sessionsPerCycle: number;
  // Local calendar day (YYYY-MM-DD) the cycle belongs to; a new day starts a fresh cycle.
  cycleDate: string;
};

export const DefaultSessionsPerCycle = 4;

export const dayKey = (date: Date): string => {
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const isBreak = (phase: Phase | 'idle' | undefined): boolean =>
  phase === 'shortBreak' || phase === 'longBreak';

// Called when a phase ends normally. Returns the updated cycle and the phase that comes next.
export const completePhase = (cycle: CycleState, finished: Phase): { cycle: CycleState; next: Phase } => {
  if (finished === 'work') {
    const completedFocus = Math.min(cycle.completedFocus + 1, cycle.sessionsPerCycle);
    const next: Phase = completedFocus >= cycle.sessionsPerCycle ? 'longBreak' : 'shortBreak';
    return { cycle: { ...cycle, completedFocus }, next };
  }
  if (finished === 'longBreak') {
    return { cycle: { ...cycle, completedFocus: 0 }, next: 'work' };
  }
  return { cycle, next: 'work' };
};

// A new calendar day starts at session 1 (only applied while nothing is running).
export const resetIfNewDay = (cycle: CycleState, now: Date): { cycle: CycleState; reset: boolean } => {
  const today = dayKey(now);
  if (cycle.cycleDate === today) {
    return { cycle, reset: false };
  }
  return { cycle: { ...cycle, completedFocus: 0, cycleDate: today }, reset: true };
};

// Focus number shown to the user ("Focus · 2 of 4"): the running/upcoming focus, or the one
// just finished while on a break.
export const focusNumber = (cycle: CycleState, phase: Phase | 'idle' | undefined, next: Phase): number => {
  if (isBreak(phase)) {
    return Math.max(cycle.completedFocus, 1);
  }
  if (phase === 'idle' && isBreak(next)) {
    return Math.max(cycle.completedFocus, 1);
  }
  return Math.min(cycle.completedFocus + 1, cycle.sessionsPerCycle);
};

// Skip (#80): the phase ends now without counting. A skipped focus doesn't add to the cycle;
// skipping a long break still closes the cycle, so the next focus is session 1 again.
export const skipPhase = (cycle: CycleState, skipped: Phase): { cycle: CycleState; next: Phase } => {
  if (skipped === 'work') {
    const next: Phase = cycle.completedFocus >= cycle.sessionsPerCycle ? 'longBreak' : 'shortBreak';
    return { cycle, next };
  }
  if (skipped === 'longBreak') {
    return { cycle: { ...cycle, completedFocus: 0 }, next: 'work' };
  }
  return { cycle, next: 'work' };
};

export type PhaseLengths = Record<Phase, number>;

// Longest gap auto-start still catches up on; after that the app simply waits (#83).
export const MaxAutoStartGapMs = 2 * 60 * 60 * 1000;

export type AutoStartPlan = {
  cycle: CycleState;
  // The phase that is running now, and how much of it is left.
  phase: Phase;
  remainingSeconds: number;
  // Phases that started and also ended while the app was away (counted as completed).
  completed: Phase[];
  // The same phases with their times, for the history (#85).
  completedRuns: { phase: Phase; startedAt: number; endedAt: number; cycleIndex: number }[];
  // When the running phase started (= when the previous one ended) and which focus number it is.
  phaseStartedAt: number;
  cycleIndex: number;
};

// Auto-start (#83): the next phase starts when the previous one ended, even if the app only
// notices later (background). Returns null when the gap is too long or a new day has begun:
// then the app waits idle, and the next start begins a fresh cycle.
export const autoStartPlan = (input: {
  cycle: CycleState;
  next: Phase;
  endedAt: number;
  now: number;
  lengths: PhaseLengths;
}): AutoStartPlan | null => {
  const { now, lengths } = input;
  if (now - input.endedAt > MaxAutoStartGapMs) return null;
  if (dayKey(new Date(now)) !== input.cycle.cycleDate) return null;

  let cycle = input.cycle;
  let phase = input.next;
  let start = input.endedAt;
  const completed: Phase[] = [];
  const completedRuns: AutoStartPlan['completedRuns'] = [];
  for (let i = 0; i < 50; i++) {
    const lengthMs = Math.max(1, lengths[phase]) * 1000;
    if (start + lengthMs > now) {
      return {
        cycle,
        phase,
        remainingSeconds: Math.max(1, Math.ceil((start + lengthMs - now) / 1000)),
        completed,
        completedRuns,
        phaseStartedAt: start,
        cycleIndex: focusNumber(cycle, phase, phase),
      };
    }
    completed.push(phase);
    completedRuns.push({ phase, startedAt: start, endedAt: start + lengthMs, cycleIndex: focusNumber(cycle, phase, phase) });
    const result = completePhase(cycle, phase);
    cycle = result.cycle;
    phase = result.next;
    start += lengthMs;
  }
  return null;
};
