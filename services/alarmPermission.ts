import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { AlarmPermission, exactAlarmQuestion, shouldAskForExactAlarm } from '../common/alarmPermission';
import { currentLanguage } from '../common/i18n';

const AskedKey = 'catadoro_exact_alarm_asked';

// Android's "Alarms & reminders" switch for this app (#126). Anywhere else, or below Android 12, it is always on.
export const getExactAlarm = async (): Promise<AlarmPermission> => {
  if (Platform.OS !== 'android') return 'granted';
  try {
    if (typeof Notifications.getExactAlarmPermissionsAsync !== 'function') return 'unknown';
    const response = await Notifications.getExactAlarmPermissionsAsync();
    return response.granted ? 'granted' : 'denied';
  } catch {
    return 'unknown';
  }
};

// Opens the system screen; comes back when the user returns to the app.
export const openExactAlarmSettings = async (): Promise<AlarmPermission> => {
  try {
    await Notifications.requestExactAlarmPermissionsAsync();
  } catch {
    // The user revoked it (Android restarts the app) or the screen could not open: the state is read again below.
  }
  return getExactAlarm();
};

const askedBefore = (): boolean => {
  try {
    return Storage.getItemSync(AskedKey) === '1';
  } catch {
    return false;
  }
};

const markAsked = () => {
  try {
    Storage.setItemSync(AskedKey, '1');
  } catch {
    // Asking again next time is harmless.
  }
};

// Called when the user starts a phase: once, explains why and offers the system screen. Never blocks the timer.
export const askForExactAlarmOnce = async (): Promise<void> => {
  if (Platform.OS !== 'android') return;
  const state = await getExactAlarm();
  if (!shouldAskForExactAlarm(state, askedBefore())) return;
  markAsked();
  const question = exactAlarmQuestion(currentLanguage());
  Alert.alert(question.title, question.message, [
    { text: question.later, style: 'cancel' },
    { text: question.allow, onPress: () => { openExactAlarmSettings(); } },
  ]);
};

// The current state, read again whenever the app comes to the front (the user may have changed it in the system).
export const useExactAlarm = () => {
  const [state, setState] = useState<AlarmPermission>('unknown');
  const refresh = useCallback(() => { getExactAlarm().then(setState); }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', next => { if (next === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const open = useCallback(async () => setState(await openExactAlarmSettings()), []);
  return { state, open };
};
