import { useMemo } from 'react';
import { useLocales } from 'expo-localization';
import { useSettingsStore } from '../../state/Settings';
import { currentPhoneLanguage } from '../../services/phoneLanguage';
import { appLanguage, Language } from './language';
import { dictionaries, TextKey } from './dictionaries';
import { Params, translate } from './translate';
export { formatNumber } from './translate';

// App language (#129). In components: `const { t, language } = useT()`, which re-renders when the
// setting or the phone language changes. Outside React (notifications, alerts): `t()` and `currentLanguage()`.

export type { TextKey } from './dictionaries';
export type { Language, LanguageSetting } from './language';

export type Translate = (key: TextKey, params?: Params) => string;

export const translator = (language: Language): Translate =>
  (key, params) => translate(dictionaries[language][key], language, params);

export const currentLanguage = (): Language => {
  const setting = useSettingsStore.getState().language;
  return setting === 'system' ? currentPhoneLanguage() : setting;
};

export const t: Translate = (key, params) => translator(currentLanguage())(key, params);

// Locale for Intl date and number formatting.
export const dateLocale = (language: Language) => (language === 'pl' ? 'pl-PL' : 'en-GB');

export const useT = () => {
  const setting = useSettingsStore(s => s.language);
  const locales = useLocales();
  const language = appLanguage(setting, locales.map(l => l.languageTag));
  return useMemo(() => ({ t: translator(language), language }), [language]);
};
