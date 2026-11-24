// The end-of-phase alert is a scheduled notification. Android 14 and newer deny "Alarms & reminders"
// (SCHEDULE_EXACT_ALARM) to a new app by default; without it Android may hold the alert back until the phone wakes up,
// so it sounds only when the app is opened again (#126). Pure rules, no imports, so node can test them.

export type AlarmPermission = 'granted' | 'denied' | 'unknown';

// The app asks once, in its own words, before sending the user to the system screen.
export const shouldAskForExactAlarm = (state: AlarmPermission, askedBefore: boolean): boolean =>
  state === 'denied' && !askedBefore;

export const ExactAlarmQuestion = {
  title: 'Ring on time',
  message:
    'To sound the alert on time when the screen is off or the app is in the background, Android needs "Alarms & reminders" '
    + 'allowed for Catadoro. Without it the alert can come late, or only when you open the app.',
  allow: 'Open settings',
  later: 'Not now',
} as const;

// What the Settings row says.
export const exactAlarmRow = (state: AlarmPermission): { subtitle: string; value: string; needsAction: boolean } => {
  switch (state) {
    case 'granted':
      return { subtitle: 'The alert sounds on time, screen off or not', value: 'On', needsAction: false };
    case 'denied':
      return { subtitle: 'Allow "Alarms & reminders", or the alert can come late', value: 'Off', needsAction: true };
    default:
      return { subtitle: 'Checking…', value: '', needsAction: false };
  }
};
