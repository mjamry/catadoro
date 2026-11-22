import { useEffect, useRef } from 'react';
import { AppState as RNAppState } from 'react-native';
import { useAppStateStore } from '../../state/AppState';
import { useAppUpdateStore } from '../../state/AppUpdate';
import useLoggerService from '../logger/LoggerService';
import { checkForNewVersion } from './versionCheck';
import { removeOldApks } from './apkInstaller';

// At most one check per hour; returning to the app is the main trigger.
const MinIntervalMs = 60 * 60 * 1000;

// Checks for a new APK on start and when the app comes back to the foreground,
// never while a focus session is running. Failures are only logged (#107).
export const useNewVersionCheck = () => {
  const log = useLoggerService('UPD');
  const running = useRef(false);

  useEffect(() => {
    const run = async (force = false) => {
      const { currentState, isPaused } = useAppStateStore.getState();
      if (currentState === 'work' && !isPaused) return;
      const { lastCheckedAt } = useAppUpdateStore.getState();
      if (!force && Date.now() - lastCheckedAt < MinIntervalMs) return;
      if (running.current) return;
      running.current = true;
      try {
        const status = await checkForNewVersion();
        if (status) log.info(`New version check: ${status}`);
        if (status === 'upToDate') await removeOldApks();
      } catch (err: any) {
        log.warning('New version check failed', err?.message);
      } finally {
        running.current = false;
      }
    };

    run(true);
    const sub = RNAppState.addEventListener('change', next => {
      if (next === 'active') run();
    });
    return () => sub.remove();
  }, []);
};
