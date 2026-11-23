import * as SQLite from 'expo-sqlite';
import { HistoryOutcome, HistoryRecord, isHistoryOutcome } from '../../common/history';
import { Phase } from '../../common/cycle';

// Session history (#85): one row per phase run, in its own SQLite file next to the settings store.
// Statistics group these rows by day, hour and period, so they live in a real table, not in a key-value blob.
//
// History must never get in the way of the timer: every call here catches its errors and falls
// back to "nothing saved" / "no rows".

const DatabaseName = 'catadoro_history.db';
const SchemaVersion = 1;

export type StoredRecord = HistoryRecord & { id: number };

let opening: Promise<SQLite.SQLiteDatabase> | undefined;

const migrate = async (db: SQLite.SQLiteDatabase) => {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SchemaVersion) return;
  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        startedAt INTEGER NOT NULL,
        endedAt INTEGER NOT NULL,
        plannedSec INTEGER NOT NULL,
        actualSec INTEGER NOT NULL,
        outcome TEXT NOT NULL,
        extendedSec INTEGER NOT NULL DEFAULT 0,
        cycleIndex INTEGER NOT NULL DEFAULT 1
      );
      CREATE INDEX IF NOT EXISTS sessions_startedAt ON sessions (startedAt);
    `);
  }
  await db.execAsync(`PRAGMA user_version = ${SchemaVersion}`);
};

const open = (): Promise<SQLite.SQLiteDatabase> => {
  if (!opening) {
    opening = (async () => {
      const db = await SQLite.openDatabaseAsync(DatabaseName);
      await migrate(db);
      return db;
    })();
    // A failed open is retried on the next call.
    opening.catch(() => { opening = undefined; });
  }
  return opening;
};

const fields = (r: HistoryRecord) =>
  [r.type, r.startedAt, r.endedAt, r.plannedSec, r.actualSec, r.outcome, r.extendedSec, r.cycleIndex];

// Returns the new row id, or null when it could not be saved.
export const saveRecord = async (record: HistoryRecord): Promise<number | null> => {
  try {
    const db = await open();
    const result = await db.runAsync(
      'INSERT INTO sessions (type, startedAt, endedAt, plannedSec, actualSec, outcome, extendedSec, cycleIndex) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      fields(record),
    );
    return result.lastInsertRowId;
  } catch {
    return null;
  }
};

// Many rows at once (the Debug seed), in one transaction. Returns how many were saved.
export const saveRecords = async (records: HistoryRecord[]): Promise<number> => {
  try {
    const db = await open();
    await db.withTransactionAsync(async () => {
      for (const r of records) {
        await db.runAsync(
          'INSERT INTO sessions (type, startedAt, endedAt, plannedSec, actualSec, outcome, extendedSec, cycleIndex) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          fields(r),
        );
      }
    });
    return records.length;
  } catch {
    return 0;
  }
};

// +5 min after a phase ended extends the row that was already written for it.
export const updateRecord = async (id: number, record: HistoryRecord): Promise<boolean> => {
  try {
    const db = await open();
    await db.runAsync(
      'UPDATE sessions SET type = ?, startedAt = ?, endedAt = ?, plannedSec = ?, actualSec = ?, outcome = ?, extendedSec = ?, cycleIndex = ? WHERE id = ?',
      [...fields(record), id],
    );
    return true;
  } catch {
    return false;
  }
};

type Row = {
  id: number; type: string; startedAt: number; endedAt: number; plannedSec: number;
  actualSec: number; outcome: string; extendedSec: number; cycleIndex: number;
};

const toRecord = (row: Row): StoredRecord | null => {
  if (!isHistoryOutcome(row.outcome)) return null;
  return {
    id: row.id,
    type: row.type as Phase,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    plannedSec: row.plannedSec,
    actualSec: row.actualSec,
    outcome: row.outcome as HistoryOutcome,
    extendedSec: row.extendedSec,
    cycleIndex: row.cycleIndex,
  };
};

// Records that started in [from, to) in milliseconds, oldest first. The stats module reads this (#87).
export const recordsInRange = async (from: number, to: number): Promise<StoredRecord[]> => {
  try {
    const db = await open();
    const rows = await db.getAllAsync<Row>('SELECT * FROM sessions WHERE startedAt >= ? AND startedAt < ? ORDER BY startedAt', [from, to]);
    return rows.map(toRecord).filter((r): r is StoredRecord => r !== null);
  } catch {
    return [];
  }
};

// Start times of the completed focus sessions since `since` (ms), for the streak (#87).
export const completedFocusStarts = async (since: number): Promise<number[]> => {
  try {
    const db = await open();
    const rows = await db.getAllAsync<{ startedAt: number }>(
      "SELECT startedAt FROM sessions WHERE type = 'work' AND outcome = 'completed' AND startedAt >= ? ORDER BY startedAt",
      [since],
    );
    return rows.map(r => r.startedAt);
  } catch {
    return [];
  }
};

// Newest first.
export const latestRecords = async (limit: number): Promise<StoredRecord[]> => {
  try {
    const db = await open();
    const rows = await db.getAllAsync<Row>('SELECT * FROM sessions ORDER BY startedAt DESC, id DESC LIMIT ?', [limit]);
    return rows.map(toRecord).filter((r): r is StoredRecord => r !== null);
  } catch {
    return [];
  }
};

export const countRecords = async (): Promise<number> => {
  try {
    const db = await open();
    const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM sessions');
    return row?.n ?? 0;
  } catch {
    return 0;
  }
};

export const clearRecords = async (): Promise<boolean> => {
  try {
    const db = await open();
    await db.runAsync('DELETE FROM sessions');
    return true;
  } catch {
    return false;
  }
};
