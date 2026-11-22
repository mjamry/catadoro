import * as Sentry from '@sentry/react-native';
import { getUpdateInfo } from '../common/updateInfo';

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
