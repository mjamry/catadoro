import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';
import React, { useEffect, useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, ReduceMotion, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Routes } from '../common/Routes';
import { useAppStateStore } from '../state/AppState';
import { useStateMachine } from '../common/StateMachine';
import { useAppSettingsStore } from '../state/AppSettings';
import { useSessionInfo } from '../state/selectors';
import { useTimersStore } from '../state/AppTimers';
import Timer from '../components/Timer';
import Wordmark from '../components/ui/Wordmark';
import TimeDisplay from '../components/ui/TimeDisplay';
import AppText from '../components/ui/AppText';
import IconButton from '../components/IconButton';
import SessionChip from '../components/timer/SessionChip';
import ControlBar from '../components/timer/ControlBar';
import { useTheme } from '../theme/useTheme';
import { breakColors, lightColors, nightBreakColors, nightColors } from '../theme/tokens';
import { NavigationProps } from './RootScreenParams';
import ErrorBoundary from '../ErrorBoundary';
import { getCatLine, getMood, moodFace } from '../common/mood';
import { lineMoodOf } from '../common/catLines';
import { useCatLinePick } from '../state/CatLines';
import { useFocusDays } from '../state/FocusDays';
import { useCatEventStore } from '../state/CatEvents';
import UpdateCard from '../components/updates/UpdateCard';
import UpdatedToast from '../components/updates/UpdatedToast';
import { useAppUpdateStore } from '../state/AppUpdate';
import { askForExactAlarmOnce } from '../services/alarmPermission';
import { shouldShowUpdateDot } from '../common/updatePrompt';
import { measureAnimation } from '../services/crashReporting';
import { useT } from '../common/i18n';

const minutesOf = (seconds: number) => Math.max(1, Math.round(seconds / 60));
// 24 h clock in both languages.
const clock = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
};

const TimerScreen = () => {
  const { spacing, isBreak, isNight } = useTheme();
  const { width, height } = useWindowDimensions();
  const nav = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();
  const stateMachine = useStateMachine();
  const { t, language } = useT();
  const info = useSessionInfo();
  const countdown = useAppStateStore(s => s.countdown);
  const totalCountdown = useAppStateStore(s => s.totalCountdown);
  const phaseEnded = useAppStateStore(s => s.phaseEnded);
  const keepScreenOn = useAppSettingsStore(s => s.keepScreenOn);
  const catName = useAppSettingsStore(s => s.catName);
  const timers = useTimersStore();
  const updateDot = shouldShowUpdateDot(useAppUpdateStore(s => s.status));

  // Cream ↔ mint background fades over ~400 ms when a break starts or ends (UI-05.2).
  const breakMix = useSharedValue(isBreak ? 1 : 0);
  const fadeShown = useRef(isBreak);
  useEffect(() => {
    // Frames of the fade itself, not of the first render (#113).
    if (fadeShown.current !== isBreak) measureAnimation('Break fade', 400);
    fadeShown.current = isBreak;
    breakMix.value = withTiming(isBreak ? 1 : 0, {
      duration: 400,
      easing: Easing.inOut(Easing.quad),
      reduceMotion: ReduceMotion.System,
    });
  }, [isBreak]);
  // The fade runs between the two backgrounds of the chosen theme: Night must not fade through the cream and mint of the light theme (#124).
  const focusBackground = (isNight ? nightColors : lightColors).background;
  const breakBackground = (isNight ? nightBreakColors : breakColors).background;
  const backgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(breakMix.value, [0, 1], [focusBackground, breakBackground]),
  }));

  useFocusEffect(() => {
    const setup = async () => {
      if(keepScreenOn){
        await activateKeepAwakeAsync();
      }
    }

    setup();
    return() => {
      deactivateKeepAwake();
    }
  });

  const focusDays = useFocusDays();
  const lastCatEvent = useCatEventStore(s => s.event?.type);
  const { phase, isPaused, nextPhase } = info;
  const inPhase = phase === 'work' || phase === 'shortBreak' || phase === 'longBreak';
  const running = inPhase && !isPaused;
  const progress = inPhase && totalCountdown > 0 ? (totalCountdown - countdown) / totalCountdown : 0;
  const moodInput = { phase, nextPhase, isPaused, progress, completedFocus: info.completedFocus };
  const mood = getMood(moodInput);
  const face = moodFace[mood];
  // A new line each time the mood changes (#128), now and then one that fits the moment (#136).
  const lineContext = { hour: new Date().getHours(), focusToday: focusDays.focusToday, extended: lastCatEvent === 'extend', streakDays: focusDays.streakDays };
  const linePick = useCatLinePick(lineMoodOf(moodInput, mood), lineContext);
  const catLine = getCatLine(moodInput, catName, language, linePick);
  // Right after a phase ran out on its own, "+5 min" continues it (#80); Reset and Skip clear this.
  const canExtend = phase === 'idle' && phaseEnded;

  // Mascot sized to the screen so everything fits on small phones (360 x 640) without scrolling.
  const mascotWidth = Math.min(width - spacing.xxl * 2, height * 0.36, 340);

  // After a long break a new cycle starts at focus 1.
  const upcomingFocus = phase === 'longBreak' || nextPhase === 'longBreak'
    ? 1
    : Math.min(info.completedFocus + 1, info.sessionsPerCycle);

  const footer = (() => {
    if (inPhase && info.endsAt) {
      const params = { number: upcomingFocus, total: info.sessionsPerCycle, minutes: minutesOf(info.nextPhaseSeconds), time: clock(info.endsAt) };
      const key = nextPhase === 'longBreak' ? 'longBreak' : nextPhase === 'shortBreak' ? 'shortBreak' : 'focus';
      return isPaused ? t(`timer.next.${key}`, params) : t(`timer.next.${key}Ends`, params);
    }
    if (nextPhase === 'work') {
      return info.focusNumber >= info.sessionsPerCycle
        ? t('timer.then.longBreak', { minutes: timers.longBreak })
        : t('timer.then.shortBreak', { minutes: timers.shortBreak });
    }
    return t('timer.then.focus', { number: upcomingFocus, total: info.sessionsPerCycle, minutes: timers.work });
  })();

  return (
    <ErrorBoundary>
      <Animated.View
        style={[
          {
            flex: 1,
            paddingTop: Constants.statusBarHeight + spacing.s,
            paddingHorizontal: spacing.l,
            paddingBottom: spacing.l + insets.bottom,
          },
          backgroundStyle,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ paddingLeft: spacing.s }}>
            <Wordmark size={28} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            <IconButton size="small" type="stats" onPress={() => nav.navigate(Routes.stats)} accessibilityLabel={t('timer.a11y.stats')} />
            <IconButton
              size="small"
              type="settings"
              badge={updateDot}
              accessibilityLabel={updateDot ? t('timer.a11y.settingsUpdate') : t('timer.a11y.settings')}
              onPress={() => nav.navigate(Routes.settings)}
            />
          </View>
        </View>

        <View style={{ marginTop: spacing.m }}>
          <SessionChip info={info} />
        </View>

        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Timer width={mascotWidth} face={face} mood={mood} />
          <View style={{ marginTop: spacing.l }}>
            <TimeDisplay seconds={inPhase ? countdown : info.nextPhaseSeconds} size={Math.min(76, width * 0.18)} />
          </View>
          <AppText variant="body" tone="muted" align="center" style={{ marginTop: spacing.xs }}>
            {catLine.name && <AppText variant="bodyStrong">{catLine.name}: </AppText>}
            {t('cat.quote', { line: catLine.line })}
          </AppText>
        </View>

        <UpdateCard phase={phase} />

        <ControlBar
          phase={phase}
          running={running}
          canExtend={canExtend}
          onPlay={() => { stateMachine.run(); askForExactAlarmOnce(); }}
          onPause={() => stateMachine.pause()}
          onExtend={() => stateMachine.extend()}
          onReset={() => stateMachine.reset()}
          onSkip={() => stateMachine.skip()}
        />

        <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.m }}>
          {footer}
        </AppText>
        <UpdatedToast phase={phase} />
      </Animated.View>
    </ErrorBoundary>
  );
};

export default TimerScreen;
