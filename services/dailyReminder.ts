import { AppState as RNAppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useSettingsStore } from '../state/Settings';
import { cleanCatName } from '../common/mood';
import { t } from '../common/i18n';
import { reportError } from './crashReporting';

// Daily reminder (#58): off by default, the app never nags on its own. When switched on, the cat asks
// for a focus every morning at 8:00. One repeating notification with a fixed id, so scheduling again
// replaces it (after a language or cat name change).

export const ReminderChannelId = 'daily-reminder';
export const ReminderKind = 'dailyReminder';
export const ReminderHour = 8;
const ReminderId = 'catadoro-daily-reminder';

// One sync at a time, so quick changes (typing the cat name) can't leave two reminders behind.
let queue: Promise<void> = Promise.resolve();

const sync = async () => {
  await Notifications.cancelScheduledNotificationAsync(ReminderId).catch(() => undefined);
  const { dailyReminder, catName } = useSettingsStore.getState();
  if (!dailyReminder) return;
  const name = cleanCatName(catName);
  await Notifications.scheduleNotificationAsync({
    identifier: ReminderId,
    content: {
      title: name ? t('notify.reminder.titleNamed', { name }) : t('notify.reminder.title'),
      body: t('notify.reminder.body'),
      data: { kind: ReminderKind },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: ReminderHour,
      minute: 0,
      channelId: ReminderChannelId,
    },
  });
};

export const syncDailyReminder = () => {
  // No logger here: useLoggerService is a React hook and must not run at module level (#131).
  queue = queue.then(sync).catch(error => reportError(error, { where: 'dailyReminder' }));
  return queue;
};

export const initDailyReminder = () => {
  syncDailyReminder();
  useSettingsStore.subscribe((state, previous) => {
    if (state.dailyReminder !== previous.dailyReminder || state.language !== previous.language || state.catName !== previous.catName) {
      syncDailyReminder();
    }
  });
  // The phone language may change in Android settings while the app is away (System language).
  RNAppState.addEventListener('change', next => {
    if (next === 'active' && useSettingsStore.getState().dailyReminder && useSettingsStore.getState().language === 'system') {
      syncDailyReminder();
    }
  });
};
