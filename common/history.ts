// Session history records (#85). Pure functions so they can be unit tested without React Native.
//
// One record per phase run. Stats (#87 and later) are built from these rows, so the fields mean:
//   startedAt / endedAt  wall-clock milliseconds; endedAt is the planned end for a completed phase
//   plannedSec           the configured length when the phase started
//   extendedSec          time added with "+5 min"
//   actualSec            time that really ran (pauses are not counted): everything for a completed
//                        phase, the elapsed part for a skipped or reset one

import type { Phase } from './cycle';

export type HistoryOutcome = 'completed' | 'skipped' | 'reset';

export type HistoryRecord = {
  type: Phase;
  startedAt: number;
  endedAt: number;
  plannedSec: number;
  actualSec: number;
  outcome: HistoryOutcome;
  extendedSec: number;
  // Focus number in the cycle (1..N); for a break, the focus session it follows.
  cycleIndex: number;
};

// A phase that is running now (kept in memory until it ends).
export type PhaseRun = {
  phase: Phase;
  startedAt: number;
  plannedSec: number;
  extendedSec: number;
  cycleIndex: number;
};

export const startRun = (phase: Phase, startedAt: number, plannedSec: number, cycleIndex: number): PhaseRun =>
  ({ phase, startedAt, plannedSec, extendedSec: 0, cycleIndex });

export const extendRun = (run: PhaseRun, seconds: number): PhaseRun =>
  ({ ...run, extendedSec: run.extendedSec + seconds });

// Closes a run. `remainingSec` is what was still left on the clock; ignored for a completed phase.
export const finishRun = (run: PhaseRun, outcome: HistoryOutcome, endedAt: number, remainingSec = 0): HistoryRecord => {
  const totalSec = run.plannedSec + run.extendedSec;
  const actualSec = outcome === 'completed' ? totalSec : Math.max(0, Math.min(totalSec, totalSec - Math.round(remainingSec)));
  return {
    type: run.phase,
    startedAt: run.startedAt,
    endedAt,
    plannedSec: run.plannedSec,
    actualSec,
    outcome,
    extendedSec: run.extendedSec,
    cycleIndex: run.cycleIndex,
  };
};

export const isHistoryOutcome = (value: unknown): value is HistoryOutcome =>
  value === 'completed' || value === 'skipped' || value === 'reset';

// One line per record for the Debug screen.
export const describeRecord = (record: HistoryRecord): string => {
  const date = new Date(record.startedAt);
  const pad = (n: number) => n.toString().padStart(2, '0');
  const when = `${pad(date.getDate())}.${pad(date.getMonth() + 1)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const mins = (sec: number) => `${Math.round(sec / 60)}m`;
  const extra = record.extendedSec > 0 ? ` +${mins(record.extendedSec)}` : '';
  return `${when} · ${record.type} #${record.cycleIndex} · ${record.outcome} · ${mins(record.actualSec)}/${mins(record.plannedSec)}${extra}`;
};
