import { create } from 'zustand';
import { UpdateStatus, VersionFile } from '../common/appVersion';

// New APK versions (#107). The update banner (#108) reads this store.
export type DownloadState = 'idle' | 'downloading' | 'downloaded' | 'failed';

type AppUpdateStore = {
  status: UpdateStatus | 'unknown';
  file: VersionFile | null;
  installedVersion: string;
  lastCheckedAt: number;
  // Set by the debug screen; real checks are skipped while it is on.
  isFake: boolean;
  download: { state: DownloadState; progress: number; fileUri: string | null; error: string | null };
  setResult: (status: UpdateStatus, file: VersionFile, installedVersion: string, isFake?: boolean) => void;
  setChecked: (installedVersion: string) => void;
  // No version file published for this channel yet: nothing newer than what is installed.
  setNothingPublished: (installedVersion: string) => void;
  setDownload: (download: Partial<AppUpdateStore['download']>) => void;
  reset: () => void;
};

const idleDownload = { state: 'idle' as DownloadState, progress: 0, fileUri: null, error: null };

export const useAppUpdateStore = create<AppUpdateStore>((set) => ({
  status: 'unknown',
  file: null,
  installedVersion: '',
  lastCheckedAt: 0,
  isFake: false,
  download: idleDownload,
  setResult: (status, file, installedVersion, isFake = false) =>
    set(s => ({
      status,
      file,
      installedVersion,
      isFake,
      lastCheckedAt: Date.now(),
      // A different version makes an earlier download useless.
      download: s.file?.latestVersion === file.latestVersion ? s.download : idleDownload,
    })),
  setChecked: (installedVersion) => set({ installedVersion, lastCheckedAt: Date.now() }),
  setNothingPublished: (installedVersion) =>
    set({ status: 'upToDate', file: null, installedVersion, lastCheckedAt: Date.now(), download: idleDownload }),
  setDownload: (download) => set(s => ({ download: { ...s.download, ...download } })),
  reset: () => set({ status: 'unknown', file: null, isFake: false, lastCheckedAt: 0, download: idleDownload }),
}));
