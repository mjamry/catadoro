import * as FileSystem from 'expo-file-system/legacy';
import { Skia } from '@shopify/react-native-skia';
import { CatFileError, CatSource, CustomCat, MaxCustomCats, checkCatFile, coatOrFallback } from '../common/customCat';
import { SavedCat, useCustomCatsStore } from '../state/CustomCats';
import { useSettingsStore } from '../state/Settings';
import { reportError } from './crashReporting';

// Custom cats on the phone (#142): one JSON file per cat in the app's document folder, not SecureStore
// (too small). Every file is checked again when read, so a damaged file is skipped instead of crashing.

const Folder = `${FileSystem.documentDirectory}cats/`;
const fileOf = (code: string) => `${Folder}${code}.json`;
const DownloadTimeoutMs = 15000;

// Skia is the real judge of a path: one it can't parse (null) rejects the file.
const skiaPathOk = (d: string): boolean => {
  try {
    return Skia.Path.MakeFromSVGString(d) !== null;
  } catch {
    return false;
  }
};

export const checkWithSkia = (text: string) => checkCatFile(text, skiaPathOk);

const ensureFolder = async () => {
  const info = await FileSystem.getInfoAsync(Folder);
  if (!info.exists) await FileSystem.makeDirectoryAsync(Folder, { intermediates: true });
};

// Reads every saved cat; a missing or damaged one is left out, and a coat that pointed to it falls back to Classic.
export const loadCustomCats = async () => {
  const cats: SavedCat[] = [];
  try {
    await ensureFolder();
    const names = await FileSystem.readDirectoryAsync(Folder);
    for (const name of names.filter(n => n.endsWith('.json'))) {
      try {
        const uri = `${Folder}${name}`;
        const [text, info] = await Promise.all([FileSystem.readAsStringAsync(uri), FileSystem.getInfoAsync(uri)]);
        const check = checkWithSkia(text);
        if (check.ok) cats.push({ code: name.slice(0, -5), cat: check.cat, savedAt: info.exists ? (info.modificationTime ?? 0) * 1000 : 0 });
      } catch {
        // one bad file doesn't stop the rest
      }
    }
  } catch (error) {
    reportError(error, { where: 'loadCustomCats' });
  }
  useCustomCatsStore.getState().set(cats);
  const { coat, setCoat } = useSettingsStore.getState();
  const fallback = coatOrFallback(coat, cats.map(c => c.code));
  if (fallback !== coat) setCoat(fallback as typeof coat);
};

export type DownloadResult =
  | { ok: true; cat: CustomCat; text: string }
  | { ok: false; error: CatFileError | 'notFound' | 'offline' };

export const downloadCatFile = async (source: CatSource): Promise<DownloadResult> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DownloadTimeoutMs);
  try {
    const response = await fetch(source.url, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
    if (response.status === 404) return { ok: false, error: 'notFound' };
    if (!response.ok) return { ok: false, error: 'offline' };
    const text = await response.text();
    const check = checkWithSkia(text);
    if (check.ok === true) return { ok: true, cat: check.cat, text };
    return { ok: false, error: (check as { error: CatFileError }).error };
  } catch {
    return { ok: false, error: 'offline' };
  } finally {
    clearTimeout(timer);
  }
};

export type SaveResult = { ok: true } | { ok: false; error: 'full' | 'failed' };

export const saveCustomCat = async (code: string, text: string): Promise<SaveResult> => {
  const cats = useCustomCatsStore.getState().cats;
  if (!cats.some(c => c.code === code) && cats.length >= MaxCustomCats) return { ok: false, error: 'full' };
  try {
    await ensureFolder();
    await FileSystem.writeAsStringAsync(fileOf(code), text);
    await loadCustomCats();
    return { ok: true };
  } catch (error) {
    reportError(error, { where: 'saveCustomCat' });
    return { ok: false, error: 'failed' };
  }
};

export const removeCustomCat = async (code: string) => {
  try {
    await FileSystem.deleteAsync(fileOf(code), { idempotent: true });
  } catch (error) {
    reportError(error, { where: 'removeCustomCat' });
  }
  await loadCustomCats();
};
