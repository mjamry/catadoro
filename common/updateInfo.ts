import * as Updates from 'expo-updates';

// What is running right now: the bundle built into the APK, or an OTA update on top of it (#105).
export type UpdateInfo = {
  enabled: boolean;
  runtime: string;
  channel: string;
  isEmbedded: boolean;
  updateId: string | null;
  createdAt: Date | null;
};

export const getUpdateInfo = (): UpdateInfo => {
  const isEmbedded = Updates.isEmbeddedLaunch;
  return {
    enabled: Updates.isEnabled,
    runtime: Updates.runtimeVersion ?? '?',
    channel: Updates.channel ?? '?',
    isEmbedded,
    updateId: isEmbedded ? null : Updates.updateId,
    createdAt: isEmbedded ? null : Updates.createdAt,
  };
};

const shortDateTime = (date: Date) => {
  const day = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const time = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  return `${day}, ${time}`;
};

// One line for Settings › About: which APK runs and which OTA update is on top of it,
// e.g. "APK 1.5.0 · update 22 Nov, 19:42" or "APK 1.5.0 · no updates yet".
export const describeUpdate = (info: UpdateInfo, apkVersion: string): string => {
  const apk = `APK ${apkVersion}`;
  if (!info.enabled) return apk;
  if (info.isEmbedded || !info.createdAt) return `${apk} · no updates yet`;
  return `${apk} · update ${shortDateTime(info.createdAt)}`;
};

// Fetch and start the newest update for this build's channel. Returns false when there is none.
export const applyLatestUpdate = async (): Promise<boolean> => {
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return false;
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
  return true;
};
