// All texts by language (#129). Each area keeps its own pair of files in en/ and pl/.
import type { Entry } from './translate';
import type { Language } from './language';
import { commonEn } from './en/common.ts';
import { settingsEn } from './en/settings.ts';
import { statsEn } from './en/stats.ts';
import { timerEn } from './en/timer.ts';
import { commonPl } from './pl/common.ts';
import { settingsPl } from './pl/settings.ts';
import { statsPl } from './pl/stats.ts';
import { timerPl } from './pl/timer.ts';

export const en = { ...commonEn, ...settingsEn, ...statsEn, ...timerEn };
export type TextKey = keyof typeof en;

export const pl: Record<TextKey, Entry> = { ...commonPl, ...settingsPl, ...statsPl, ...timerPl };

export const dictionaries: Record<Language, Record<TextKey, Entry>> = { en, pl };
