import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import { getUpdateInfo } from '../common/updateInfo';
import { breadcrumbOf, logsText, makeReferenceCode } from '../common/logs';
import type { DebugLogEntry } from '../common/DebugLogEntry';
import { useDebugStore } from '../state/DebugState';
import { useSettingsStore } from '../state/Settings';

// Crash reports (#106). Off in local development and when no DSN is set for the build.
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const buildType = process.env.EXPO_PUBLIC_BUILD_TYPE || 'unknown';

export const crashReportingEnabled = !__DEV__ && !!dsn;

export const initCrashReporting = () => {
  if (!crashReportingEnabled) return;

  Sentry.init({
    dsn,
    environment: buildType,
    // No personal data, no session replay; performance tracing comes later (#113).
    sendDefaultPii: false,
    tracesSampleRate: 0,
    attachStacktrace: true,
    // The SDK's own console breadcrumbs are dropped: our log lines are added instead, without personal data (#114).
    beforeBreadcrumb: breadcrumb => (breadcrumb.category === 'console' ? null : breadcrumb),
  });

  // Which bundle crashed: the one in the APK or an OTA update on top of it.
  const update = getUpdateInfo();
  Sentry.setTags({
    buildType,
    channel: update.channel,
    runtime: update.runtime,
    updateId: update.updateId ?? 'embedded',
  });
};

// What must stay on the phone: the cat's name.
const secrets = () => [useSettingsStore.getState().catName];

// Log lines become breadcrumbs, so a crash report shows what happened just before (#114).
export const addLogBreadcrumb = (entry: DebugLogEntry) => {
  if (!crashReportingEnabled) return;
  Sentry.addBreadcrumb(breadcrumbOf(entry, secrets()));
};

export type SendLogsResult = { ok: true; code: string } | { ok: false; reason: 'off' };

// "Send logs to the developer" (#114): the recent log goes to Sentry as a text attachment on an info event,
// tagged with a short code the tester can quote. The SDK keeps events it can't send yet and sends them later.
export const sendLogs = (): SendLogsResult => {
  if (!crashReportingEnabled) return { ok: false, reason: 'off' };
  const code = makeReferenceCode();
  const update = getUpdateInfo();
  const header = [
    `Catadoro ${Constants.expoConfig?.version ?? '?'} · ${buildType}`,
    `Channel ${update.channel} · runtime ${update.runtime.slice(0, 7)} · ${update.isEmbedded ? 'embedded bundle' : `update ${update.updateId}`}`,
    `Reference ${code}`,
    '',
  ];
  const text = logsText(useDebugStore.getState().logs, secrets(), header);
  Sentry.withScope(scope => {
    scope.setTag('logRef', code);
    scope.setLevel('info');
    scope.addAttachment({ filename: `catadoro-log-${code}.txt`, data: text, contentType: 'text/plain' });
    Sentry.captureMessage(`Logs sent from the app (${code})`);
  });
  return { ok: true, code };
};

export const reportError = (error: unknown, context?: Record<string, unknown>) => {
  if (!crashReportingEnabled) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
};

// Debug screen helpers, to check that reports arrive.
export const sendTestError = () => {
  if (!crashReportingEnabled) return false;
  Sentry.captureException(new Error(`Test error from the debug screen (${new Date().toISOString()})`));
  return true;
};

export const nativeTestCrash = () => {
  if (!crashReportingEnabled) return false;
  Sentry.nativeCrash();
  return true;
};

export const wrapRoot = <P extends Record<string, unknown>>(component: React.ComponentType<P>) =>
  crashReportingEnabled ? Sentry.wrap(component) : component;
