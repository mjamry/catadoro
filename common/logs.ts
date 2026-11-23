// Logs that leave the phone (#114): trimmed, free of personal data, easy to quote. Pure, tested in __tests__.
// No value imports, so node can run the tests.

import type { DebugLogEntry } from './DebugLogEntry';

// The in-app log keeps this many lines (it used to grow without limit); an upload sends the latest ones.
export const MaxStoredLogs = 500;
export const MaxSentLogs = 300;
// Extra data attached to a log line is cut here.
const MaxDataChars = 300;

export const trimLogs = <T>(logs: T[], max = MaxStoredLogs): T[] =>
  logs.length > max ? logs.slice(logs.length - max) : logs;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const EmailPattern = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

// Takes out what must stay on the phone: the words in `secrets` (the cat's name) and anything that looks like an email.
export const redact = (text: string, secrets: string[] = []): string => {
  let result = text.replace(EmailPattern, '<email>');
  for (const secret of secrets) {
    const word = secret.trim();
    // A one-letter name would blank out half the log: skip it.
    if (word.length < 2) continue;
    result = result.replace(new RegExp(escapeRegExp(word), 'gi'), '<name>');
  }
  return result;
};

const dataText = (data: unknown[] | undefined): string => {
  if (!data || data.length === 0) return '';
  let json: string;
  try {
    json = JSON.stringify(data);
  } catch {
    return ' [data not printable]';
  }
  if (!json) return '';
  return ` ${json.length > MaxDataChars ? `${json.slice(0, MaxDataChars)}…` : json}`;
};

export const formatLogLine = (entry: DebugLogEntry, secrets: string[] = []): string =>
  redact(`[${entry.timestamp}] [${entry.level}] [${entry.prefix ?? '-'}] ${entry.message}${dataText(entry.data)}`, secrets);

// The text of an upload: a few facts, then the latest lines, oldest first.
export const logsText = (entries: DebugLogEntry[], secrets: string[] = [], header: string[] = [], max = MaxSentLogs): string =>
  [...header, ...trimLogs(entries, max).map(entry => formatLogLine(entry, secrets))].join('\n');

// Six characters without look-alikes (no 0/O, 1/I/L), easy to read out or type.
const CodeAlphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const makeReferenceCode = (random: () => number = Math.random, length = 6): string => {
  let code = '';
  for (let i = 0; i < length; i++) code += CodeAlphabet[Math.floor(random() * CodeAlphabet.length) % CodeAlphabet.length];
  return code;
};

export type BreadcrumbLevel = 'error' | 'warning' | 'info' | 'debug';

const levels: Record<DebugLogEntry['level'], BreadcrumbLevel> = { E: 'error', W: 'warning', I: 'info', D: 'debug' };

// One log line as a Sentry breadcrumb, so a crash report shows what happened just before.
export const breadcrumbOf = (entry: DebugLogEntry, secrets: string[] = []) => ({
  category: 'log',
  level: levels[entry.level] ?? 'info',
  message: redact(`[${entry.prefix ?? '-'}] ${entry.message}`, secrets),
});

// Feedback (#115): a message is needed, an email only if it looks like one.
export const feedbackReady = (message: string): boolean => message.trim().length >= 3;

export const validEmail = (email: string): boolean => {
  const value = email.trim();
  return value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
};
