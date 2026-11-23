import { HistoryRecord } from '../../common/history';
import { saveRecord } from './HistoryRepository';

// Fake history for developing and checking the stats screen (#87). Debug screen only.
// A believable pattern: busy weekdays, a lighter weekend, the odd skipped or reset phase.
// The same numbers every time, so screenshots can be compared.

const Minute = 60 * 1000;
const FocusMin = 25;
const ShortMin = 5;
const LongMin = 15;

// Small deterministic pseudo-random sequence (no Math.random, so the seed is repeatable).
const sequence = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

export const fakeHistory = (now: number, weeks = 8): HistoryRecord[] => {
  const random = sequence(85);
  const records: HistoryRecord[] = [];
  const today = new Date(now);

  for (let back = weeks * 7; back >= 0; back--) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    // Some days off, more at the weekend.
    if (random() < (weekend ? 0.6 : 0.15)) continue;
    const sessions = weekend ? 1 + Math.floor(random() * 3) : 3 + Math.floor(random() * 6);

    let cursor = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9 + Math.floor(random() * 2), Math.floor(random() * 30)).getTime();
    for (let i = 1; i <= sessions; i++) {
      const cycleIndex = ((i - 1) % 4) + 1;
      const roll = random();
      const outcome = roll < 0.12 ? 'reset' : roll < 0.18 ? 'skipped' : 'completed';
      const ranMin = outcome === 'completed' ? FocusMin : Math.round(FocusMin * (0.2 + random() * 0.6));
      records.push({
        type: 'work',
        startedAt: cursor,
        endedAt: cursor + ranMin * Minute,
        plannedSec: FocusMin * 60,
        actualSec: ranMin * 60,
        outcome,
        extendedSec: 0,
        cycleIndex,
      });
      cursor += ranMin * Minute;

      const long = cycleIndex === 4;
      const breakMin = long ? LongMin : ShortMin;
      const breakDone = random() > 0.15;
      records.push({
        type: long ? 'longBreak' : 'shortBreak',
        startedAt: cursor,
        endedAt: cursor + (breakDone ? breakMin : 0) * Minute,
        plannedSec: breakMin * 60,
        actualSec: breakDone ? breakMin * 60 : 0,
        outcome: breakDone ? 'completed' : 'skipped',
        extendedSec: 0,
        cycleIndex,
      });
      cursor += (breakDone ? breakMin : 0) * Minute;
    }
  }
  return records;
};

// Writes the fake rows; returns how many were saved.
export const seedHistory = async (now = Date.now(), weeks = 8): Promise<number> => {
  let saved = 0;
  for (const record of fakeHistory(now, weeks)) {
    if ((await saveRecord(record)) !== null) saved++;
  }
  return saved;
};
