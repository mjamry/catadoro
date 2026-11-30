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

// Performance (#113): a share of app starts and screen changes is traced, with slow and frozen frames.
// Low on purpose: enough for a baseline per version without using up the Sentry quota.
const TracesSampleRate = 0.2;
const navigationIntegration = Sentry.reactNavigationIntegration({ enableTimeToInitialDisplay: true });

// Release health per version and OTA update (#111): every OTA gets its own version, so the release is the
// version and the update ID is the dist. Crash-free sessions and users are then shown per version in Sentry.
// Source maps are matched by debug ID, so these names don't have to match the upload.
const releaseName = () => {
  const appId = Constants.expoConfig?.android?.package ?? 'catadoro';
  return `${appId}@${Constants.expoConfig?.version ?? 'unknown'}`;
};

let started = false;

export const initCrashReporting = () => {
  // Started from index.js before the app code loads (#133); once is enough.
  if (!crashReportingEnabled || started) return;
  started = true;

  const update = getUpdateInfo();
  Sentry.init({
    dsn,
    environment: buildType,
    release: releaseName(),
    dist: update.updateId ?? 'embedded',
    // One session per app start or return after 30 s in the background (the SDK default).
    enableAutoSessionTracking: true,
    // No personal data, no session replay.
    sendDefaultPii: false,
    tracesSampleRate: TracesSampleRate,
    // Cold and warm start, slow and frozen frames, and JS stalls (#113).
    enableAppStartTracking: true,
    enableNativeFramesTracking: true,
    enableStallTracking: true,
    integrations: [navigationIntegration],
    attachStacktrace: true,
    // The SDK's own console breadcrumbs are dropped: our log lines are added instead, without personal data (#114).
    beforeBreadcrumb: breadcrumb => (breadcrumb.category === 'console' ? null : breadcrumb),
  });

  // Which bundle crashed: the one in the APK or an OTA update on top of it.
  Sentry.setTags({
    appVersion: Constants.expoConfig?.version ?? 'unknown',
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
// The recent log as a text file: a few facts, then the latest lines without personal data.
const logAttachment = (code: string) => {
  const update = getUpdateInfo();
  const header = [
    `Catadoro ${Constants.expoConfig?.version ?? '?'} · ${buildType}`,
    `Channel ${update.channel} · runtime ${update.runtime.slice(0, 7)} · ${update.isEmbedded ? 'embedded bundle' : `update ${update.updateId}`}`,
    `Reference ${code}`,
    '',
  ];
  return {
    filename: `catadoro-log-${code}.txt`,
    data: logsText(useDebugStore.getState().logs, secrets(), header),
    contentType: 'text/plain',
  };
};

export const sendLogs = (): SendLogsResult => {
  if (!crashReportingEnabled) return { ok: false, reason: 'off' };
  const code = makeReferenceCode();
  const attachment = logAttachment(code);
  Sentry.withScope(scope => {
    scope.setTag('logRef', code);
    scope.setLevel('info');
    scope.addAttachment(attachment);
    Sentry.captureMessage(`Logs sent from the app (${code})`);
  });
  return { ok: true, code };
};

export type FeedbackInput = { message: string; email: string; withLogs: boolean };
export type FeedbackResult = { ok: true; code: string | null } | { ok: false; reason: 'off' };

// "Send feedback" (#115): arrives in Sentry as user feedback tagged with version and update ID,
// optionally with the recent log (and its reference code). The email is only what the user typed.
export const sendFeedback = ({ message, email, withLogs }: FeedbackInput): FeedbackResult => {
  if (!crashReportingEnabled) return { ok: false, reason: 'off' };
  const code = withLogs ? makeReferenceCode() : null;
  const update = getUpdateInfo();
  Sentry.captureFeedback(
    {
      message: message.trim().slice(0, 2000),
      email: email.trim() || undefined,
      source: 'app',
      tags: {
        appVersion: Constants.expoConfig?.version ?? 'unknown',
        updateId: update.updateId ?? 'embedded',
        channel: update.channel,
        ...(code ? { logRef: code } : {}),
      },
    },
    code ? { attachments: [logAttachment(code)] } : undefined,
  );
  return { ok: true, code };
};

// An OTA update that failed to start, or another expo-updates error (#133).
export const reportUpdateProblem = (message: string, extra: Record<string, string>) => {
  if (!crashReportingEnabled) return;
  Sentry.withScope(scope => {
    scope.setLevel('warning');
    scope.setTag('area', 'updates');
    scope.setExtras(extra);
    Sentry.captureMessage(message);
  });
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

// Screen changes become traces with time to first display (#113).
export const registerNavigation = (container: unknown) => {
  if (!crashReportingEnabled) return;
  navigationIntegration.registerNavigationContainer(container);
};

// Slow and frozen frames during one animation, e.g. a bottom sheet sliding up or the break fade (#113).
// An idle span: it ends shortly after the animation, and the SDK attaches the frame counts to it.
export const measureAnimation = (name: string, durationMs: number) => {
  if (!crashReportingEnabled) return;
  Sentry.startIdleSpan({ name, op: 'ui.animation' }, { idleTimeout: durationMs + 300, finalTimeout: durationMs + 3000 });
};

// Usage stats (#109, PL-06.5): every event the user agreed to send is also counted as a Sentry metric,
// so the dashboard (sessions per day, completion rate, users per version, update card funnel) can be read
// without a paid Observe plan. Called only after the yes; the same fixed, anonymous attributes.
export const recordUsageEvent = (name: string, attributes?: Record<string, string | number | boolean>) => {
  if (!crashReportingEnabled) return;
  Sentry.metrics.count(`usage.${name}`, 1, attributes ? { attributes } : undefined);
};

// Timer reliability (#112), only with the user's yes to anonymous stats: Sentry metrics can be
// charted per Android version and maker, which Observe's custom events can't on the current plan.
// The count comes with every usage event (recordUsageEvent); this adds the gap as a distribution.
export const recordTimerAlert = (attributes: Record<string, string | number>, gapSec: number | null) => {
  if (!crashReportingEnabled) return;
  if (gapSec !== null) Sentry.metrics.distribution('timer.alert_gap', gapSec, { unit: 'second', attributes });
};

export const wrapRoot = <P extends Record<string, unknown>>(component: React.ComponentType<P>) =>
  crashReportingEnabled ? Sentry.wrap(component) : component;
