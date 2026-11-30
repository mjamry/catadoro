import * as Updates from 'expo-updates';
import Storage from 'expo-sqlite/kv-store';
import { newProblems, UpdateLogEntry } from '../common/updateHealth';
import { reportUpdateProblem } from './crashReporting';

// Update health (#133): when an OTA update fails to start, expo-updates quietly falls back to the
// bundle in the APK. This reports that (and other expo-updates errors) to Sentry once, after the start.

const LastReportedKey = 'catadoro_update_problems_reported_at';
const LogWindowMs = 7 * 24 * 60 * 60 * 1000;

export const readUpdateLog = async (): Promise<UpdateLogEntry[]> => {
  if (!Updates.isEnabled) return [];
  try {
    return (await Updates.readLogEntriesAsync(LogWindowMs)) as UpdateLogEntry[];
  } catch {
    return [];
  }
};

export const reportUpdateHealth = async () => {
  if (!Updates.isEnabled) return;
  if (Updates.isEmergencyLaunch) {
    reportUpdateProblem('Emergency launch: running the bundle built into the APK', {
      reason: Updates.emergencyLaunchReason ?? 'unknown',
    });
  }
  const lastReportedAt = Number(Storage.getItemSync(LastReportedKey) ?? 0) || 0;
  const problems = newProblems(await readUpdateLog(), lastReportedAt);
  problems.forEach(entry => reportUpdateProblem(`expo-updates ${entry.level}: ${entry.code}`, {
    message: entry.message,
    updateId: entry.updateId ?? 'none',
    at: new Date(entry.timestamp).toISOString(),
  }));
  if (problems.length > 0) Storage.setItemSync(LastReportedKey, String(problems[problems.length - 1].timestamp));
};
