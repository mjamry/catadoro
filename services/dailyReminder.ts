import { AppState as RNAppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useSettingsStore } from '../state/Settings';
import { useCatEventStore } from '../state/CatEvents';
import { cleanCatName } from '../common/mood';
import { t } from '../common/i18n';
import { reminderTimes } from '../common/reminder';
import { completedFocusStarts } from './history/HistoryRepository';
import { reportError } from './crashReporting';

// Daily reminder (#58, #137): off by default, the app never nags on its own. When switched on, the cat asks
// for a focus at the chosen time on days without a completed focus. One notification per day is scheduled
// ahead (see common/reminder.ts); the plan is made again on start, on return to the app, after a finished
// focus and when the setting, language or cat name changes.

export const ReminderChannelId = 'daily-reminder';
export const ReminderKind = 'dailyReminder';
// The repeating reminder of 1.6.2/1.6.3 (#58), removed when the plan is made.
const OldRepeatingId = 'catadoro-daily-reminder';
const IdPrefix = 'catadoro-reminder-';

// One sync at a time, so quick changes (typing the cat name) can't leave reminders behind.
let queue: Promise<void> = Promise.resolve();

const cancelPlanned = async () => {
  await Notifications.cancelScheduledNotificationAsync(OldRepeatingId).catch(() => undefined);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled
    .filter(n => n.identifier.startsWith(IdPrefix) || n.content.data?.kind === ReminderKind)
    .map(n => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => undefined)));
};

const focusDoneToday = async (now: number) => {
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  return (await completedFocusStarts(midnight.getTime())).length > 0;
};

const sync = async () => {
  await cancelPlanned();
  const { dailyReminder, reminderMin, catName } = useSettingsStore.getState();
  if (!dailyReminder) return;
  const now = Date.now();
  const name = cleanCatName(catName);
  const content = {
    title: name ? t('notify.reminder.titleNamed', { name }) : t('notify.reminder.title'),
    body: t('notify.reminder.body'),
    data: { kind: ReminderKind },
  };
  const times = reminderTimes(now, reminderMin, await focusDoneToday(now));
  for (const at of times) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${IdPrefix}${at}`,
      content,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: ReminderChannelId },
    });
  }
};

export const syncDailyReminder = () => {
  // No logger here: useLoggerService is a React hook and must not run at module level (#131).
  queue = queue.then(sync).catch(error => reportError(error, { where: 'dailyReminder' }));
  return queue;
};

export const initDailyReminder = () => {
  syncDailyReminder();
  useSettingsStore.subscribe((state, previous) => {
    if (state.dailyReminder !== previous.dailyReminder || state.reminderMin !== previous.reminderMin
      || state.language !== previous.language || state.catName !== previous.catName) {
      syncDailyReminder();
    }
  });
  // A finished focus drops today's reminder.
  useCatEventStore.subscribe((state, previous) => {
    if (state.seq !== previous.seq && state.event?.type === 'focusEnd' && useSettingsStore.getState().dailyReminder) {
      syncDailyReminder();
    }
  });
  // Back in the app: a new day may have started, or the phone language changed.
  RNAppState.addEventListener('change', next => {
    if (next === 'active' && useSettingsStore.getState().dailyReminder) syncDailyReminder();
  });
};
