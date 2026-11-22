import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Application from 'expo-application';
import { useAppUpdateStore } from '../../state/AppUpdate';

// Downloading a new APK and handing it to the Android installer (#107).
// The app is not on Google Play, so the user has to allow installs from Catadoro once.

const FLAG_GRANT_READ_URI_PERMISSION = 1;
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;

const apkPath = (version: string) => `${FileSystem.cacheDirectory}catadoro-${version}.apk`;

let active: FileSystem.DownloadResumable | null = null;

export const downloadApk = async (): Promise<string | null> => {
  const { file, setDownload } = useAppUpdateStore.getState();
  if (!file || active) return null;

  const target = apkPath(file.latestVersion);
  const existing = await FileSystem.getInfoAsync(target);
  if (existing.exists && useAppUpdateStore.getState().download.state === 'downloaded') {
    return target;
  }

  setDownload({ state: 'downloading', progress: 0, fileUri: null, error: null });
  active = FileSystem.createDownloadResumable(file.apkUrl, target, {}, ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
    if (totalBytesExpectedToWrite > 0) {
      setDownload({ progress: totalBytesWritten / totalBytesExpectedToWrite });
    }
  });
  try {
    const result = await active.downloadAsync();
    if (!result || result.status !== 200) {
      throw new Error(`Download failed (HTTP ${result?.status ?? '?'})`);
    }
    setDownload({ state: 'downloaded', progress: 1, fileUri: result.uri });
    return result.uri;
  } catch (err: any) {
    setDownload({ state: 'failed', error: err?.message ?? 'Download failed' });
    await FileSystem.deleteAsync(target, { idempotent: true });
    return null;
  } finally {
    active = null;
  }
};

export const cancelDownload = async () => {
  if (!active) return;
  const current = active;
  active = null;
  await current.cancelAsync();
  useAppUpdateStore.getState().setDownload({ state: 'idle', progress: 0, fileUri: null, error: null });
};

// Opens the system installer. If installs from Catadoro aren't allowed yet,
// Android shows its own prompt with a link to the setting.
export const installApk = async (fileUri: string) => {
  const contentUri = await FileSystem.getContentUriAsync(fileUri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
  });
};

// "Install unknown apps" setting for this app.
export const openInstallPermissionSettings = () =>
  IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.MANAGE_UNKNOWN_APP_SOURCES, {
    data: `package:${Application.applicationId}`,
  });

// Old APKs pile up in the cache otherwise.
export const removeOldApks = async (keepVersion?: string) => {
  const dir = FileSystem.cacheDirectory;
  if (!dir) return;
  const names = await FileSystem.readDirectoryAsync(dir);
  await Promise.all(
    names
      .filter(n => /^catadoro-.*\.apk$/.test(n) && n !== `catadoro-${keepVersion}.apk`)
      .map(n => FileSystem.deleteAsync(dir + n, { idempotent: true })),
  );
};
