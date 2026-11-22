import { useEffect, useRef, useState } from "react";
import { AppState, useAppStateStore } from "../state/AppState";
import { useTimersStore } from "../state/AppTimers";
import * as Notifications from 'expo-notifications';
import { useBackFromBackgroundMonitor } from "../BackFromBackgroundMonitor";
import useNotificationProvider, { NotificationDto } from "./Notifications";
import { useNotificationChannelIdStore } from "../state/AppNotifications";
import { useTimeInSeconds } from "./Hooks";
import { track } from '../services/analytics/analytics';
import { isPhase, progressBucket } from './analyticsEvents';
import { useAnalyticsStore } from '../state/Analytics';
import useLoggerService from "../services/logger/LoggerService";
import { useAppSettingsStore } from "../state/AppSettings";
import { completePhase, resetIfNewDay } from "./cycle";

// START -> idle -> work -> (I) idle -> s break ->
// idle -> work -> (II) idle -> s break ->
// idle -> work -> (III) idle -> s break ->
// idle -> work -> (IV) idle -> L break -> END
// The number of work units per cycle comes from settings; rules live in ./cycle.ts

const OneSecond = 1000;
const DefaultExtendTime = 5;

type IStateMachine = {
  run: () => void;
  pause: () => void;
  extend: () => void;
}

export const useStateMachine = (): IStateMachine => {
  const setCountdown = useAppStateStore(s => s.setCountdown);
  const updateCountdown = useAppStateStore(s => s.correctCountdown);
  const decreaseCountdown = useAppStateStore(s => s.decreaseCountdown);
  const setCurrent = useAppStateStore(s => s.setCurrentState);
  const setNext = useAppStateStore(s => s.setNextState);
  const next = useAppStateStore(s => s.nextState);
  const countdownLeft = useAppStateStore(s => s.countdown);
  const current = useAppStateStore(s => s.currentState);
  const previous = useAppStateStore(s => s.previousState);
  const notificationChannelId = useNotificationChannelIdStore(s => s.notificationChannelId);

  const workTime = useTimeInSeconds(useTimersStore(s => s.work));
  const shortBreakTime = useTimeInSeconds(useTimersStore(s => s.shortBreak));
  const longBreakTime = useTimeInSeconds(useTimersStore(s => s.longBreak));

  const responseListener = useRef<Notifications.Subscription>(undefined);
  const notificationListener = useRef<Notifications.Subscription>(undefined);
  const stateSub = useRef<any>(undefined);
  const countdownInterval = useRef<any>(undefined);
  const scheduledNotificationId = useRef('');
  // Set while an ended phase is extended by +5 min, so finishing the extension doesn't count it twice.
  const extending = useRef(false);

  const notificationProvider = useNotificationProvider();
  const backgroundStateMonitor = useBackFromBackgroundMonitor();

  const extendTimeInSeconds = useTimeInSeconds(DefaultExtendTime);
  const log = useLoggerService('SM');

  const getCountdown = (state: AppState) => {
    switch (state){
      case 'work':
        return workTime;
      case 'shortBreak':
        return shortBreakTime;
      case 'longBreak':
        return longBreakTime;
      case 'idle':
      default:
        return 0;
    }
  }

  const handleStateChange = (current: AppState, previous: AppState) => {
    if(current !== 'idle'){
      return;
    }
    if(extending.current){
      extending.current = false;
      return;
    }
    if(previous === 'work' || previous === 'shortBreak' || previous === 'longBreak'){
      const store = useAppStateStore.getState();
      const { cycle, next } = completePhase({
        completedFocus: store.completedFocus,
        cycleDate: store.cycleDate,
        sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
      }, previous);
      store.setCycle(cycle);
      setNext(next);
      track({ name: 'session.completed', attributes: { phase: previous, plannedMin: Math.round(getCountdown(previous) / 60), focusInCycle: cycle.completedFocus } });
      // Ask about anonymous stats once, after the first finished focus session (#109).
      const analytics = useAnalyticsStore.getState();
      if (previous === 'work' && analytics.loaded && analytics.consent === 'unknown') analytics.showAsk();
      log.info(`Cycle: ${cycle.completedFocus}/${cycle.sessionsPerCycle} done, next ${next}`);
    }
  }

  const handleTimeEnd = () => {
    cleanUp();
    setCountdown(0);
    setCurrent('idle');
  }

  useEffect(() => {
    //notification received
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      log.info(`Timer end: ${notification.request.content.title}`, new Date(notification.date).toISOString(), notification.request.identifier);
      handleTimeEnd();
    });

    //TODO think if this is somehow useful
    //notification response
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      log.info('Notification response',response.notification.date, response.notification.request.identifier, response.notification);
    });

    // internal app state
    stateSub.current = useAppStateStore.subscribe(
      (s) => s.currentState,
      handleStateChange
    );

    return () => {
      stateSub.current();
      notificationListener.current?.remove();
      responseListener.current?.remove();
      backgroundStateMonitor.stop();
    }
  }, [])

  const scheduleNotification = async (time: number, state: AppState) => {
    Notifications.dismissAllNotificationsAsync();
    countdownInterval.current = setInterval(decreaseCountdown, OneSecond);
    scheduledNotificationId.current = await Notifications.scheduleNotificationAsync({
      content: notificationProvider.provide(state),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        channelId: notificationChannelId,
        seconds: time
      },
    });
  }

  const run = async () => {
    let state = current;
    if(countdownInterval.current === undefined){
      if(current === 'idle' || current === undefined) {
        state = next;
        const store = useAppStateStore.getState();
        const { cycle, reset } = resetIfNewDay({
          completedFocus: store.completedFocus,
          cycleDate: store.cycleDate,
          sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
        }, new Date());
        if(reset){
          store.setCycle(cycle);
          setNext('work');
          state = 'work';
          log.info('New day: cycle restarted');
        }
        setCurrent(state);
      }

      let timeInSeconds = 0;
      if(countdownLeft === 0){
        timeInSeconds = getCountdown(state)
        setCountdown(timeInSeconds);
        if (isPhase(state)) track({ name: 'session.started', attributes: { phase: state, plannedMin: Math.round(timeInSeconds / 60) } });
      } else {
        timeInSeconds = countdownLeft;
        updateCountdown(timeInSeconds);
      }

      if(state !== 'idle'){
        await scheduleNotification(timeInSeconds, state);
        backgroundStateMonitor.start(handleTimeEnd);
      }

      useAppStateStore.getState().setPaused(false);
      log.info(`Run: ${state}`, timeInSeconds, scheduledNotificationId.current);
    }
  }

  const extend = async () => {
    if(countdownInterval.current === undefined){
      if(current === 'idle'){
        extending.current = true;
        setCurrent(previous);
        setCountdown(extendTimeInSeconds);
        await scheduleNotification(extendTimeInSeconds, previous);
        backgroundStateMonitor.start(handleTimeEnd);
        if (isPhase(previous)) track({ name: 'session.extended', attributes: { phase: previous } });
        log.info(`Extend: ${previous}`, extendTimeInSeconds, scheduledNotificationId.current);
      }
    }
  }

  const pause = () => {
    cleanUp();
    const { totalCountdown, countdown } = useAppStateStore.getState();
    if (isPhase(current) && totalCountdown > 0) {
      track({ name: 'session.paused', attributes: { phase: current, progressPct: progressBucket((totalCountdown - countdown) / totalCountdown) } });
    }
    useAppStateStore.getState().setPaused(true);
    log.info(`Pause: ${current}`, countdownLeft);
    Notifications.cancelScheduledNotificationAsync(scheduledNotificationId.current);
  }

  const cleanUp = () => {
    clearInterval(countdownInterval.current);
    countdownInterval.current = undefined;
    backgroundStateMonitor.stop();
  }

  return {
    run,
    pause,
    extend,
  }
}