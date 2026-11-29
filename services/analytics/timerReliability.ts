import { Platform } from 'react-native';
import * as Battery from 'expo-battery';
import * as Notifications from 'expo-notifications';
import { track } from './analytics';
import { useAnalyticsStore } from '../../state/Analytics';
import { recordTimerAlert } from '../crashReporting';
import type { OnOff, Phase, TimerAlertAttributes } from '../../common/analyticsEvents';
import { AlertSource, deliveredAt, gapBucket, gapSeconds, makerName } from '../../common/timerReliability';

// Timer reliability (#112): one event per phase end, opt-in only (the same yes as the usage stats).

const consented = () => {
  const { consent, loaded } = useAnalyticsStore.getState();
  return loaded && consent === 'granted';
};

const onOff = async (read: () => Promise<boolean>): Promise<OnOff> => {
  try {
    return (await read()) ? 'on' : 'off';
  } catch {
    return 'unknown';
  }
};

const androidVersion = () => (Platform.OS === 'android' && typeof Platform.Version === 'number' ? Platform.Version : 0);
const maker = () => makerName((Platform.constants as { Manufacturer?: string }).Manufacturer);

const send = async (phase: Phase, plannedEndMs: number, delivered: number | null, source: AlertSource) => {
  const bucket = gapBucket(plannedEndMs, delivered);
  const gapSec = delivered === null ? -1 : gapSeconds(plannedEndMs, delivered);
  const attributes: TimerAlertAttributes = {
    phase, bucket, gapSec, source,
    android: androidVersion(),
    maker: maker(),
    batterySaver: await onOff(Battery.isLowPowerModeEnabledAsync),
    batteryOptimized: await onOff(Battery.isBatteryOptimizationEnabledAsync),
  };
  track({ name: 'timer.alert', attributes });
  const { gapSec: _, ...tags } = attributes;
  recordTimerAlert(tags, delivered === null ? null : gapSec);
};

// The alert arrived while the app was open: its delivery time is on the notification.
export const reportAlertInForeground = (phase: Phase, plannedEndMs: number, deliveredAtMs: number) => {
  if (!consented() || !plannedEndMs) return;
  send(phase, plannedEndMs, deliveredAtMs, 'foreground').catch(() => undefined);
};

// The app came back after the planned end: look for the alert in the tray to see when it came.
export const reportAlertAfterReturn = async (phase: Phase, plannedEndMs: number, alertId: string) => {
  if (!consented() || !plannedEndMs) return;
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    const tray = presented.map(n => ({ id: n.request.identifier, date: n.date }));
    await send(phase, plannedEndMs, deliveredAt(tray, alertId), 'tray');
  } catch {
    // Reliability stats must never get in the way of the timer.
  }
};
