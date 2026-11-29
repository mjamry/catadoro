import { getLocales } from 'expo-localization';
import { Language, phoneLanguage } from '../common/i18n/language';

// The phone's languages in order of preference, mapped to one the app has (#129).
export const currentPhoneLanguage = (): Language => {
  try {
    return phoneLanguage(getLocales().map(locale => locale.languageTag));
  } catch {
    return 'en';
  }
};
