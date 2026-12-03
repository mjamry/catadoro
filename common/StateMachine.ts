import { useEffect, useRef, useState } from "react";
import { AppState as ReactAppState } from "react-native";
import { useSettingsStore } from "../state/Settings";
import { currentLanguage, Language } from "./i18n";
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
import { Phase, autoStartPlan, completePhase, focusNumber, resetIfNewDay, skipPhase } from "./cycle";
import { resolveAlertChannel } from "../services/alertChannels";
import { PhaseRun, extendRun, finishRun, startRun } from "./history";
import { saveRecord, updateRecord } from "../services/history/HistoryRepository";
import { emitCatEvent } from "../state/CatEvents";
import { reportAlertAfterReturn, reportAlertInForeground } from "../services/analytics/timerReliability";
import { ReminderKind } from "../services/dailyReminder";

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
  reset: () => void;
  skip: () => void;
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
  // Set by Reset and Skip, so going back to idle doesn't count the phase as completed (#80).
  const endedManually = useRef(false);
  // Auto-start (#83): the alarm for the phase after the running one, so it still rings if the app is away.
  const chainedNotificationId = useRef('');
  // When the last phase ran out (its planned end), and whether auto-start should pick up from there.
  const lastEndedAt = useRef(0);
  const pendingAutoStart = useRef(false);
  // History (#85): the phase that is running now, and the row written when the last one completed
  // (so "+5 min" after the end can extend that row instead of adding a second one).
  const phaseRun = useRef<PhaseRun | null>(null);
  const lastCompleted = useRef<{ run: PhaseRun; id: Promise<number | null> } | null>(null);
  // Timer reliability (#112): the alert already measured, so one phase end is reported once.
  const measuredAlertId = useRef('');
  // The language the scheduled alerts were written in (#129); a change reschedules them.
  const scheduledLanguage = useRef<Language | null>(null);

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

  // The focus number a phase belongs to, read from the current cycle.
  const cycleIndexFor = (phase: Phase) => {
    const store = useAppStateStore.getState();
    return focusNumber({
      completedFocus: store.completedFocus,
      cycleDate: store.cycleDate,
      sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
    }, phase, phase);
  }

  const beginRun = (phase: Phase, plannedSec: number, startedAt = Date.now(), cycleIndex = cycleIndexFor(phase)) => {
    phaseRun.current = startRun(phase, startedAt, plannedSec, cycleIndex);
    lastCompleted.current = null;
  }

  // Writes the history row of a phase that ended on its own (also when it ended in the background).
  const recordCompleted = (endedAt: number) => {
    const run = phaseRun.current;
    phaseRun.current = null;
    if (!run) return;
    lastCompleted.current = { run, id: saveRecord(finishRun(run, 'completed', endedAt)) };
  }

  // The extension after the end finished: the row written at the end grows by the extra time.
  const recordExtensionEnd = (endedAt: number) => {
    const run = phaseRun.current;
    const saved = lastCompleted.current;
    phaseRun.current = null;
    if (!run || !saved) return;
    lastCompleted.current = { run, id: saved.id };
    saved.id.then(id => { if (id !== null) updateRecord(id, finishRun(run, 'completed', endedAt)); });
  }

  // Skip and Reset: the elapsed part is kept, marked with how the phase ended.
  const recordStopped = (outcome: 'skipped' | 'reset', remainingSec: number) => {
    const run = phaseRun.current;
    phaseRun.current = null;
    // Stopping the +5 min that follows an ended phase: that phase stays as it was completed.
    if (!run || extending.current) return;
    saveRecord(finishRun(run, outcome, Date.now(), remainingSec));
  }

  const handleStateChange = (current: AppState, previous: AppState) => {
    if(current !== 'idle'){
      return;
    }
    if(extending.current){
      extending.current = false;
      // Also drops a Reset/Skip flag left over from stopping the extension.
      const stopped = endedManually.current;
      endedManually.current = false;
      if (!stopped) recordExtensionEnd(lastEndedAt.current || Date.now());
      return;
    }
    if(endedManually.current){
      endedManually.current = false;
      return;
    }
    if(previous === 'work' || previous === 'shortBreak' || previous === 'longBreak'){
      recordCompleted(lastEndedAt.current || Date.now());
      emitCatEvent(previous === 'work' ? { type: 'focusEnd' } : { type: 'breakEnd' });
      const store = useAppStateStore.getState();
      const { cycle, next } = completePhase({
        completedFocus: store.completedFocus,
        cycleDate: store.cycleDate,
        sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
      }, previous);
      store.setCycle(cycle);
      setNext(next);
      useAppStateStore.setState({ phaseEnded: true });
      if (useAppSettingsStore.getState().autoStart) pendingAutoStart.current = true;
      track({ name: 'session.completed', attributes: { phase: previous, plannedMin: Math.round(getCountdown(previous) / 60), focusInCycle: cycle.completedFocus } });
      // Ask about anonymous stats once, after the first finished focus session (#109).
      const analytics = useAnalyticsStore.getState();
      if (previous === 'work' && analytics.loaded && analytics.consent === 'unknown') analytics.showAsk();
      log.info(`Cycle: ${cycle.completedFocus}/${cycle.sessionsPerCycle} done, next ${next}`);
    }
  }

  const handleTimeEnd = () => {
    lastEndedAt.current = useAppStateStore.getState().countdownEndTime || Date.now();
    cleanUp();
    setCountdown(0);
    setCurrent('idle');
  }

  // The running phase's alert, if it wasn't measured yet; read before the end resets the countdown (#112).
  const alertToMeasure = (alertId: string) => {
    const { currentState, countdownEndTime } = useAppStateStore.getState();
    if (!alertId || alertId !== scheduledNotificationId.current || measuredAlertId.current === alertId) return null;
    if (!isPhase(currentState) || !countdownEndTime) return null;
    measuredAlertId.current = alertId;
    return { phase: currentState, plannedEnd: countdownEndTime };
  }

  // Back in the app after the planned end: the end is handled, then the tray tells when the alert came.
  const handleEndAfterReturn = () => {
    const alertId = scheduledNotificationId.current;
    const alert = alertToMeasure(alertId);
    handleTimeEnd();
    if (alert) reportAlertAfterReturn(alert.phase, alert.plannedEnd, alertId);
  }

  useEffect(() => {
    //notification received
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      // Only the timer's own alarms end a phase; the daily reminder (#58) and update notices don't.
      const kind = notification.request.content.data?.kind;
      if (kind === ReminderKind || kind === 'updateReady') return;
      log.info(`Timer end: ${notification.request.content.title}`, new Date(notification.date).toISOString(), notification.request.identifier);
      const alert = alertToMeasure(notification.request.identifier);
      if (alert) reportAlertInForeground(alert.phase, alert.plannedEnd, notification.date);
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

    // Language setting changed, or the phone's language (per-app language in Android settings) while away (#129).
    const languageSub = useSettingsStore.subscribe((s, prev) => {
      if (s.language !== prev.language) rescheduleForLanguage.current();
    });
    const foregroundSub = ReactAppState.addEventListener('change', next => {
      if (next === 'active') rescheduleForLanguage.current();
    });

    return () => {
      languageSub();
      foregroundSub.remove();
      stateSub.current();
      notificationListener.current?.remove();
      responseListener.current?.remove();
      backgroundStateMonitor.stop();
    }
  }, [])

  const lengths = (): Record<Phase, number> => ({ work: workTime, shortBreak: shortBreakTime, longBreak: longBreakTime });

  // A picked phone sound whose channel is gone falls back to the phone's default sound (#140).
  const alarm = async (state: AppState, seconds: number) => {
    const { vibrate, customSoundUri } = useAppSettingsStore.getState();
    const channelId = await resolveAlertChannel(notificationChannelId, vibrate, customSoundUri);
    return Notifications.scheduleNotificationAsync({
      content: notificationProvider.provide(state),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        channelId,
        seconds,
      },
    });
  };

  const cancelChained = async () => {
    if (!chainedNotificationId.current) return;
    const id = chainedNotificationId.current;
    chainedNotificationId.current = '';
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
  }

  // Cancels the alarm of the running phase and, with auto-start, the one after it.
  const cancelAlarms = async () => {
    if (scheduledNotificationId.current) {
      const id = scheduledNotificationId.current;
      scheduledNotificationId.current = '';
      await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    }
    await cancelChained();
  }

  const scheduleNotification = async (time: number, state: AppState) => {
    Notifications.dismissAllNotificationsAsync();
    countdownInterval.current = setInterval(decreaseCountdown, OneSecond);
    await scheduleAlarms(time, state);
  }

  // The running phase's alarm and, with auto-start, the chained one; texts in the language of this moment (#129).
  const scheduleAlarms = async (time: number, state: AppState) => {
    await cancelChained();
    scheduledLanguage.current = currentLanguage();
    scheduledNotificationId.current = await alarm(state, time);
    // With auto-start the next phase follows by itself, so its end gets an alarm too (#83).
    if (useAppSettingsStore.getState().autoStart && isPhase(state)) {
      const store = useAppStateStore.getState();
      const { next } = completePhase({
        completedFocus: store.completedFocus,
        cycleDate: store.cycleDate,
        sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
      }, state);
      chainedNotificationId.current = await alarm(next, time + lengths()[next]);
    }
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
        if (isPhase(state)) {
          beginRun(state, timeInSeconds);
          emitCatEvent(state === 'work' ? { type: 'focusStart' } : { type: 'breakStart', long: state === 'longBreak' });
          track({ name: 'session.started', attributes: { phase: state, plannedMin: Math.round(timeInSeconds / 60), auto: false } });
        }
      } else {
        timeInSeconds = countdownLeft;
        updateCountdown(timeInSeconds);
      }

      if(state !== 'idle'){
        await scheduleNotification(timeInSeconds, state);
        backgroundStateMonitor.start(handleEndAfterReturn);
      }

      useAppStateStore.setState({ phaseEnded: false });
      useAppStateStore.getState().setPaused(false);
      log.info(`Run: ${state}`, timeInSeconds, scheduledNotificationId.current);
    }
  }

  // +5 min (#80): right after a phase ran out (continues it), or while it runs or is paused.
  const extend = async () => {
    const store = useAppStateStore.getState();
    if (current === 'idle') {
      if (countdownInterval.current !== undefined || !store.phaseEnded || !isPhase(previous)) return;
      extending.current = true;
      // The phase that just completed carries on: same row, more time.
      if (lastCompleted.current) phaseRun.current = extendRun(lastCompleted.current.run, extendTimeInSeconds);
      setCurrent(previous);
      setCountdown(extendTimeInSeconds);
      await scheduleNotification(extendTimeInSeconds, previous);
      backgroundStateMonitor.start(handleEndAfterReturn);
      useAppStateStore.setState({ phaseEnded: false });
      emitCatEvent({ type: 'extend' });
      track({ name: 'session.extended', attributes: { phase: previous } });
      log.info(`Extend after end: ${previous}`, extendTimeInSeconds, scheduledNotificationId.current);
      return;
    }
    if (!isPhase(current)) return;
    const remaining = store.countdown + extendTimeInSeconds;
    if (phaseRun.current) phaseRun.current = extendRun(phaseRun.current, extendTimeInSeconds);
    // The ring keeps its position: total and remaining both grow by 5 minutes.
    useAppStateStore.setState({ totalCountdown: store.totalCountdown + extendTimeInSeconds });
    if (store.isPaused) {
      useAppStateStore.setState({ countdown: remaining });
    } else {
      cleanUp();
      await cancelAlarms();
      updateCountdown(remaining);
      await scheduleNotification(remaining, current);
      backgroundStateMonitor.start(handleEndAfterReturn);
    }
    emitCatEvent({ type: 'extend' });
    track({ name: 'session.extended', attributes: { phase: current } });
    log.info(`Extend: ${current}`, remaining, scheduledNotificationId.current);
  }

  const progressNow = () => {
    const { totalCountdown, countdown } = useAppStateStore.getState();
    return totalCountdown > 0 ? progressBucket((totalCountdown - countdown) / totalCountdown) : 0;
  }

  // Stops the running or paused phase; the next phase is set by the caller.
  const stopPhase = async () => {
    cleanUp();
    await cancelAlarms();
    endedManually.current = true;
    setCurrent('idle');
    useAppStateStore.setState({ phaseEnded: false });
  }

  // Reset (#80): back to the start of the same phase, full length; nothing is counted.
  const reset = async () => {
    if (!isPhase(current)) return;
    const phase = current;
    const progressPct = progressNow();
    recordStopped('reset', useAppStateStore.getState().countdown);
    await stopPhase();
    setNext(phase);
    if (phase === 'work') emitCatEvent({ type: 'focusReset' });
    track({ name: 'session.reset', attributes: { phase, progressPct } });
    log.info(`Reset: ${phase}`);
  }

  // Skip (#80): ends the running phase now, or skips the upcoming one when idle; nothing is counted.
  const skip = async () => {
    const store = useAppStateStore.getState();
    const cycleInput = {
      completedFocus: store.completedFocus,
      cycleDate: store.cycleDate,
      sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
    };
    const started = isPhase(current);
    const phase = started ? current : store.nextState;
    if (!isPhase(phase)) return;
    const progressPct = started ? progressNow() : 0;
    if (started) {
      recordStopped('skipped', store.countdown);
      await stopPhase();
    } else {
      // Skipping the upcoming phase: it never ran, so it is recorded with no time.
      beginRun(phase, lengths()[phase]);
      recordStopped('skipped', lengths()[phase]);
    }
    const { cycle, next } = skipPhase(cycleInput, phase);
    store.setCycle(cycle);
    setNext(next);
    useAppStateStore.setState({ phaseEnded: false });
    if (phase !== 'work') emitCatEvent({ type: 'skipBreak' });
    track({ name: 'session.skipped', attributes: { phase, progressPct, started } });
    log.info(`Skip: ${phase} -> ${next}`);
  }

  const pause = () => {
    cleanUp();
    const { totalCountdown, countdown } = useAppStateStore.getState();
    if (isPhase(current) && totalCountdown > 0) {
      track({ name: 'session.paused', attributes: { phase: current, progressPct: progressBucket((totalCountdown - countdown) / totalCountdown) } });
    }
    useAppStateStore.getState().setPaused(true);
    log.info(`Pause: ${current}`, countdownLeft);
    cancelAlarms();
  }

  const cleanUp = () => {
    clearInterval(countdownInterval.current);
    countdownInterval.current = undefined;
    backgroundStateMonitor.stop();
  }

  // The app language changed while a phase runs (#129, FT-18.5): the scheduled alerts (and the chained auto-start one)
  // are scheduled again for the time left, so they come in the new language. Paused or idle: nothing is scheduled.
  const rescheduleRunning = async () => {
    const { currentState, countdownEndTime, isPaused } = useAppStateStore.getState();
    const running = !!scheduledNotificationId.current && countdownInterval.current !== undefined && !isPaused && isPhase(currentState);
    if (!running || scheduledLanguage.current === currentLanguage()) return;
    const remaining = Math.round((countdownEndTime - Date.now()) / OneSecond);
    // Too close to the end (or already past it): the alert in the old language is left to ring.
    if (!countdownEndTime || remaining < 2) return;
    await cancelAlarms();
    // Paused, reset or ended meanwhile: those paths handle the alarms themselves.
    if (countdownInterval.current === undefined || useAppStateStore.getState().isPaused || useAppStateStore.getState().currentState !== currentState) return;
    await scheduleAlarms(remaining, currentState);
    log.info(`Alert rescheduled for language ${scheduledLanguage.current}`, remaining, scheduledNotificationId.current);
  }
  const rescheduleForLanguage = useRef(rescheduleRunning);
  rescheduleForLanguage.current = rescheduleRunning;

  // Auto-start (#83): after a phase ran out, start the next one from the moment it ended.
  const autoStart = async () => {
    const store = useAppStateStore.getState();
    const plan = autoStartPlan({
      cycle: { completedFocus: store.completedFocus, cycleDate: store.cycleDate, sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle },
      next: store.nextState as Phase,
      endedAt: lastEndedAt.current || Date.now(),
      now: Date.now(),
      lengths: lengths(),
    });
    if (!plan || !isPhase(store.nextState)) {
      log.info('Auto-start: waiting (long gap or new day)');
      return;
    }
    plan.completed.forEach(phase => track({ name: 'session.completed', attributes: { phase, plannedMin: Math.round(lengths()[phase] / 60), focusInCycle: plan.cycle.completedFocus } }));
    // Phases that ran and ended while the app was away still belong in the history.
    plan.completedRuns.forEach(r => saveRecord(finishRun(startRun(r.phase, r.startedAt, lengths()[r.phase], r.cycleIndex), 'completed', r.endedAt)));
    beginRun(plan.phase, lengths()[plan.phase], plan.phaseStartedAt, plan.cycleIndex);
    store.setCycle(plan.cycle);
    setNext(plan.phase);
    setCurrent(plan.phase);
    setCountdown(lengths()[plan.phase]);
    updateCountdown(plan.remainingSeconds);
    useAppStateStore.setState({ phaseEnded: false });
    useAppStateStore.getState().setPaused(false);
    await scheduleNotification(plan.remainingSeconds, plan.phase);
    backgroundStateMonitor.start(handleEndAfterReturn);
    emitCatEvent(plan.phase === 'work' ? { type: 'focusStart' } : { type: 'breakStart', long: plan.phase === 'longBreak' });
    track({ name: 'session.started', attributes: { phase: plan.phase, plannedMin: Math.round(lengths()[plan.phase] / 60), auto: true } });
    log.info(`Auto-start: ${plan.phase}`, plan.remainingSeconds, plan.completed);
  }

  const phaseEnded = useAppStateStore(s => s.phaseEnded);
  useEffect(() => {
    if (!pendingAutoStart.current || current !== 'idle' || !phaseEnded) return;
    pendingAutoStart.current = false;
    autoStart();
  }, [current, phaseEnded, next]);

  return {
    run,
    pause,
    extend,
    reset,
    skip,
  }
}