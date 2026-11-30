// App language (#129): a small translator. Pure, so it runs in the unit tests.
import type { Language } from './language';

// A text with {placeholders}, or plural forms chosen by the `count` param.
// Polish uses one (1 minuta), few (2–4, 22–24 … minuty) and many (5–21, 25 … minut); English one and other.
export type Plural = { one: string; few?: string; many?: string; other: string };
export type Entry = string | Plural;
export type Params = Record<string, string | number>;

export type PluralCategory = 'one' | 'few' | 'many' | 'other';

// Hand-written rules instead of Intl.PluralRules: Hermes on Android doesn't have it everywhere.
export const pluralCategory = (language: Language, n: number): PluralCategory => {
  if (!Number.isInteger(n)) return 'other';
  const abs = Math.abs(n);
  if (abs === 1) return 'one';
  if (language === 'pl') {
    const ten = abs % 10;
    const hundred = abs % 100;
    if (ten >= 2 && ten <= 4 && !(hundred >= 12 && hundred <= 14)) return 'few';
    return 'many';
  }
  return 'other';
};

export const fill = (template: string, params?: Params): string =>
  params ? template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match)) : template;

export const translate = (entry: Entry | undefined, language: Language, params?: Params): string => {
  if (entry === undefined) return '';
  if (typeof entry === 'string') return fill(entry, params);
  const count = Number(params?.count ?? 0);
  const form = entry[pluralCategory(language, count)] ?? entry.other;
  return fill(form, params);
};

// Numbers in the app language (#138): "42.5" in English, "42,5" in Polish. By hand, not Intl.NumberFormat,
// so it is the same in Node tests and on every phone. `fixed` keeps the decimals ("12.0" while downloading).
export const formatNumber = (value: number, language: Language, decimals = 1, fixed = false): string => {
  if (!Number.isFinite(value)) return '';
  const text = fixed ? value.toFixed(decimals) : String(Number(value.toFixed(decimals)));
  return language === 'pl' ? text.replace('.', ',') : text;
};
