import { AppState as RNAppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { downloadApk, installApk, openInstallPermissionSettings } from '../../services/updates/apkInstaller';
import { track } from '../../services/analytics/analytics';
import { t } from '../../common/i18n';

const install = async (uri: string, version: string) => {
  track({ name: 'update.install_started', attributes: { version } });
  await installApk(uri);
};

// Channel for "update ready" notifications; created with the other channels in App.tsx.
export const UpdateChannelId = 'app-updates';

export type SheetStep = 'whatsNew' | 'primer' | 'downloading' | 'failed';

const notifyReady = async (version: string) => {
  if (RNAppState.currentState === 'active') return;
  await Notifications.scheduleNotificationAsync({
    content: { title: t('update.notify.readyTitle', { version }), body: t('update.notify.readyBody'), data: { kind: 'updateReady' } },
    trigger: { channelId: UpdateChannelId },
  });
};

// Downloads (if needed) and installs. Returns the step the sheet should show next.
export const startDownload = async (): Promise<SheetStep | 'done'> => {
  const { file } = useAppUpdateStore.getState();
  if (!file) return 'whatsNew';
  const uri = await downloadApk();
  if (!uri) {
    return useAppUpdateStore.getState().download.state === 'failed' ? 'failed' : 'downloading';
  }
  // The sheet may have been hidden meanwhile: then the ready card and a notification take over.
  if (useUpdatePromptsStore.getState().sheetVisible && RNAppState.currentState === 'active') {
    await install(uri, file.latestVersion);
    useUpdatePromptsStore.getState().hideSheet();
    return 'done';
  }
  await notifyReady(file.latestVersion);
  return 'done';
};

// Main button of the What's new sheet: install a finished download, ask for the permission
// once before the first install, or start downloading.
export const nextStepFor = (): SheetStep | 'install' => {
  const { download } = useAppUpdateStore.getState();
  if (download.state === 'downloaded' && download.fileUri) return 'install';
  if (download.state === 'downloading') return 'downloading';
  return useUpdatePromptsStore.getState().primerSeen ? 'downloading' : 'primer';
};

export const openPermissionAndDownload = async () => {
  useUpdatePromptsStore.getState().setPrimerSeen();
  // The download runs while the user is in settings; the install starts when they come back.
  await openInstallPermissionSettings().catch(() => undefined);
};

export const installDownloaded = async () => {
  const { download, file } = useAppUpdateStore.getState();
  if (download.state === 'downloaded' && download.fileUri) {
    await install(download.fileUri, file?.latestVersion ?? '?');
  }
};
