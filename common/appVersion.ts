// Version file and version comparison for new APK releases (#107). Pure, so it can be unit tested.

// Published as `version-<channel>.json` on the latest GitHub Release.
export type VersionFile = {
  latestVersion: string;
  minVersion: string;
  apkUrl: string;
  sizeMb: number;
  notes: string[];
  publishedAt: string;
};

export type UpdateStatus = 'upToDate' | 'available' | 'required';

const parse = (version: string): number[] | null => {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  return match ? match.slice(1).map(Number) : null;
};

// -1 when a < b, 0 when equal, 1 when a > b. Throws on a malformed version.
export const compareVersions = (a: string, b: string): number => {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) throw new Error(`Malformed version: ${!pa ? a : b}`);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
};

export const getUpdateStatus = (installed: string, file: VersionFile): UpdateStatus => {
  if (compareVersions(installed, file.minVersion) < 0) return 'required';
  if (compareVersions(installed, file.latestVersion) < 0) return 'available';
  return 'upToDate';
};

// Accepts only a complete, sane file; anything else is treated as "no information".
export const parseVersionFile = (data: unknown): VersionFile | null => {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  const isVersion = (v: unknown) => typeof v === 'string' && parse(v) !== null;
  if (!isVersion(d.latestVersion) || !isVersion(d.minVersion)) return null;
  if (typeof d.apkUrl !== 'string' || !d.apkUrl.startsWith('https://')) return null;
  if (compareVersions(d.minVersion as string, d.latestVersion as string) > 0) return null;
  return {
    latestVersion: d.latestVersion as string,
    minVersion: d.minVersion as string,
    apkUrl: d.apkUrl,
    sizeMb: typeof d.sizeMb === 'number' && d.sizeMb > 0 ? d.sizeMb : 0,
    notes: Array.isArray(d.notes) ? d.notes.filter((n): n is string => typeof n === 'string').slice(0, 5) : [],
    publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : '',
  };
};

// The uat and production APKs are separate apps, so each channel has its own file.
export const versionFileUrl = (channel: string) =>
  `https://github.com/mjamry/catadoro/releases/latest/download/version-${channel}.json`;
