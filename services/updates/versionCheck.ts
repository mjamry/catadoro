import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { getUpdateStatus, parseVersionFile, UpdateStatus, versionFileUrl } from '../../common/appVersion';
import { useAppUpdateStore } from '../../state/AppUpdate';

const TimeoutMs = 10000;

// The version of the installed APK (OTA updates don't change it).
export const installedVersion = () => Application.nativeApplicationVersion ?? '0.0.0';

// The version the user runs, APK plus OTA (e.g. 1.5.14), as in Settings › About; shown on the update screens (#130).
export const runningVersion = () => Constants.expoConfig?.version ?? installedVersion();

// Fetches this channel's version file and stores the result. Returns null when there is
// no usable answer (offline, no file yet, no channel in dev): the caller stays silent.
export const checkForNewVersion = async (): Promise<UpdateStatus | null> => {
  const store = useAppUpdateStore.getState();
  if (store.isFake) return store.status === 'unknown' ? null : store.status;

  const channel = Updates.channel;
  const installed = installedVersion();
  if (!channel) {
    store.setChecked(installed);
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TimeoutMs);
  try {
    const response = await fetch(versionFileUrl(channel), {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    // 404: no release with this channel's version file yet, so nothing newer is published.
    if (response.status === 404) {
      store.setNothingPublished(installed);
      return 'upToDate';
    }
    if (!response.ok) {
      store.setChecked(installed);
      return null;
    }
    const file = parseVersionFile(await response.json());
    if (!file) {
      store.setChecked(installed);
      return null;
    }
    const status = getUpdateStatus(installed, file);
    store.setResult(status, file, installed);
    return status;
  } finally {
    clearTimeout(timer);
  }
};
