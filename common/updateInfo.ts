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

const shortDate = (date: Date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// One line for Settings › About, e.g. "Update from 22 Nov included".
export const describeUpdate = (info: UpdateInfo): string | undefined => {
  if (!info.enabled) return undefined;
  if (info.isEmbedded || !info.createdAt) return 'No updates yet';
  return `Update from ${shortDate(info.createdAt)} included`;
};

// Fetch and start the newest update for this build's channel. Returns false when there is none.
export const applyLatestUpdate = async (): Promise<boolean> => {
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return false;
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
  return true;
};
