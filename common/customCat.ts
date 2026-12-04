// Custom cat (#142, FT-21): a coat made by hand from the owner's photos, imported by code or link.
// Only the coat is personal (fur, inner ears, markings, eye colour); head and face stay the same so the
// animation keeps working. Pure, so the checks are unit tested; Skia's path check is passed in.

export const CatFileVersion = 1;
export const MaxFileBytes = 8 * 1024;
export const MaxPatterns = 12;
export const MaxNameLength = 24;
export const MaxCustomCats = 5;

// Cat files are static files named by their code.
export const CatFilesBase = 'https://mjamry.github.io/catadoro/cats/';

export type CustomCatPattern = { d: string; color: string };
export type CustomCat = {
  v: number;
  name: string;
  fur: string;
  ears: string;
  eyes?: string;
  patterns: CustomCatPattern[];
};

export type CatFileError =
  | 'tooBig' | 'notJson' | 'newerVersion' | 'badVersion' | 'badName'
  | 'badColour' | 'tooManyPatterns' | 'badPath';

export type CatFileCheck = { ok: true; cat: CustomCat } | { ok: false; error: CatFileError };

const Colour = /^#[0-9A-Fa-f]{6}$/;
const isColour = (value: unknown): value is string => typeof value === 'string' && Colour.test(value);

// Without Skia (tests, the script): only the characters of SVG path data, and a move first.
export const looksLikePath = (d: string): boolean => /^\s*[Mm][\d\s.,eE+\-MmLlHhVvCcSsQqTtAaZz]*$/.test(d);

// Byte size of the file as UTF-8, without TextEncoder (not in every Hermes build).
const utf8Bytes = (text: string): number => {
  let bytes = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
};

export const checkCatFile = (text: string, pathOk: (d: string) => boolean = looksLikePath): CatFileCheck => {
  if (utf8Bytes(text) > MaxFileBytes) return { ok: false, error: 'tooBig' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, error: 'notJson' };
  const r = raw as Record<string, unknown>;
  if (typeof r.v !== 'number' || !Number.isInteger(r.v) || r.v < 1) return { ok: false, error: 'badVersion' };
  if (r.v > CatFileVersion) return { ok: false, error: 'newerVersion' };
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  if (!name || name.length > MaxNameLength) return { ok: false, error: 'badName' };
  if (!isColour(r.fur) || !isColour(r.ears) || (r.eyes !== undefined && !isColour(r.eyes))) return { ok: false, error: 'badColour' };
  if (!Array.isArray(r.patterns)) return { ok: false, error: 'badPath' };
  if (r.patterns.length > MaxPatterns) return { ok: false, error: 'tooManyPatterns' };
  const patterns: CustomCatPattern[] = [];
  for (const p of r.patterns) {
    if (typeof p !== 'object' || p === null) return { ok: false, error: 'badPath' };
    const { d, color } = p as Record<string, unknown>;
    if (!isColour(color)) return { ok: false, error: 'badColour' };
    if (typeof d !== 'string' || !d.trim() || !pathOk(d)) return { ok: false, error: 'badPath' };
    patterns.push({ d, color });
  }
  return {
    ok: true,
    cat: { v: r.v, name, fur: r.fur, ears: r.ears, ...(r.eyes ? { eyes: r.eyes as string } : {}), patterns },
  };
};

// Codes look like MISO-7K3Q: letters and digits, a dash, letters and digits.
const CodePattern = /^[A-Z0-9]{3,8}-[A-Z0-9]{4,8}$/;
export const isCatCode = (code: string): boolean => CodePattern.test(code);

export type CatSource = { code: string; url: string };

// What the user typed: a code ("miso-7k3q"), a link to the cat file, or a link with ?cat=CODE.
export const parseCatInput = (input: string): CatSource | null => {
  const text = input.trim();
  if (!text) return null;
  const asCode = text.toUpperCase().replace(/\s+/g, '');
  if (isCatCode(asCode)) return { code: asCode, url: `${CatFilesBase}${asCode}.json` };
  if (!/^https:\/\//i.test(text)) return null;
  const query = /[?&]cat=([A-Za-z0-9-]+)/.exec(text)?.[1]?.toUpperCase();
  if (query && isCatCode(query)) return { code: query, url: `${CatFilesBase}${query}.json` };
  const fromFile = /\/([A-Za-z0-9-]+)\.json(?:[?#].*)?$/.exec(text)?.[1]?.toUpperCase();
  if (fromFile && isCatCode(fromFile)) return { code: fromFile, url: text };
  return null;
};

export const CustomPrefix = 'custom:';
export const customCoatId = (code: string) => `${CustomPrefix}${code}`;
export const isCustomCoatId = (id: unknown): id is string =>
  typeof id === 'string' && id.startsWith(CustomPrefix) && isCatCode(id.slice(CustomPrefix.length));
export const codeOfCoat = (id: string): string | null => (isCustomCoatId(id) ? id.slice(CustomPrefix.length) : null);

// The coat to show: a custom cat that is no longer on the phone falls back to Classic.
export const coatOrFallback = (id: string, savedCodes: readonly string[]): string => {
  const code = codeOfCoat(id);
  if (code === null) return id;
  return savedCodes.includes(code) ? id : 'classic';
};
