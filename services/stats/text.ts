// Texts for the pure stats functions (#129). They take a language instead of importing common/i18n/index.ts,
// which pulls in React Native and would break the Node unit tests.
import { dictionaries, type TextKey } from '../../common/i18n/dictionaries.ts';
import { translate, type Params } from '../../common/i18n/translate.ts';
import type { Language } from '../../common/i18n/language.ts';

export type { Language } from '../../common/i18n/language.ts';

export const text = (language: Language, key: TextKey, params?: Params): string =>
  translate(dictionaries[language][key], language, params);
