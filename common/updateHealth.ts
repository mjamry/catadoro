// Update health (#133): which expo-updates log entries are worth a report. Pure, so it is unit tested.

export type UpdateLogEntry = {
  timestamp: number;
  message: string;
  code: string;
  level: string;
  updateId?: string;
};

// At most this many entries per start, so one bad day doesn't flood Sentry.
export const MaxReportsPerStart = 5;

// Errors newer than the last one reported, oldest first.
export const newProblems = (entries: UpdateLogEntry[], lastReportedAt: number): UpdateLogEntry[] =>
  entries
    .filter(entry => (entry.level === 'error' || entry.level === 'fatal') && entry.timestamp > lastReportedAt)
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-MaxReportsPerStart);

// One short line per entry for the Debug screen.
export const describeEntry = (entry: UpdateLogEntry): string => {
  const time = new Date(entry.timestamp).toISOString().slice(5, 19).replace('T', ' ');
  const update = entry.updateId ? ` · ${entry.updateId.slice(0, 8)}` : '';
  return `${time} ${entry.level} ${entry.code}${update}: ${entry.message}`.slice(0, 240);
};
