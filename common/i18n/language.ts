// App language (#129, FT-18.1). Pure, so the choice is unit tested; the phone's list comes from expo-localization.

export type Language = 'en' | 'pl';
export type LanguageSetting = 'system' | Language;

export const Languages: Language[] = ['en', 'pl'];

// The first of the phone's preferred languages the app has, else English.
export const phoneLanguage = (languageTags: (string | null | undefined)[]): Language => {
  for (const tag of languageTags) {
    const code = (tag ?? '').toLowerCase().split(/[-_]/)[0];
    if ((Languages as string[]).includes(code)) return code as Language;
  }
  return 'en';
};

export const appLanguage = (setting: LanguageSetting | undefined, languageTags: (string | null | undefined)[]): Language =>
  setting === 'en' || setting === 'pl' ? setting : phoneLanguage(languageTags);
