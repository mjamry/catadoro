// The end-of-phase alert is a scheduled notification. Android 14 and newer deny "Alarms & reminders"
// (SCHEDULE_EXACT_ALARM) to a new app by default; without it Android may hold the alert back until the phone wakes up,
// so it sounds only when the app is opened again (#126). Pure rules, so node can test them; the texts come from the
// pure dictionaries, in the language passed in (#129).
import type { Language } from './i18n/language';
import { dictionaries, type TextKey } from './i18n/dictionaries.ts';
import { translate } from './i18n/translate.ts';

const text = (language: Language, key: TextKey) => translate(dictionaries[language][key], language);

export type AlarmPermission = 'granted' | 'denied' | 'unknown';

// The app asks once, in its own words, before sending the user to the system screen.
export const shouldAskForExactAlarm = (state: AlarmPermission, askedBefore: boolean): boolean =>
  state === 'denied' && !askedBefore;

export const exactAlarmQuestion = (language: Language = 'en') => ({
  title: text(language, 'notify.exactAlarm.title'),
  message: text(language, 'notify.exactAlarm.message'),
  allow: text(language, 'notify.exactAlarm.allow'),
  later: text(language, 'notify.exactAlarm.later'),
});

// English, kept for existing callers.
export const ExactAlarmQuestion = exactAlarmQuestion('en');

// What the Settings row says.
export const exactAlarmRow = (state: AlarmPermission, language: Language = 'en'): { subtitle: string; value: string; needsAction: boolean } => {
  switch (state) {
    case 'granted':
      return { subtitle: text(language, 'notify.exactAlarm.grantedSubtitle'), value: text(language, 'notify.exactAlarm.on'), needsAction: false };
    case 'denied':
      return { subtitle: text(language, 'notify.exactAlarm.deniedSubtitle'), value: text(language, 'notify.exactAlarm.off'), needsAction: true };
    default:
      return { subtitle: text(language, 'notify.exactAlarm.checking'), value: '', needsAction: false };
  }
};
