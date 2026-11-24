import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ErrorBoundary from '../../ErrorBoundary';
import ScreenHeader from '../../components/ui/ScreenHeader';
import AppText from '../../components/ui/AppText';
import Stepper from '../../components/ui/Stepper';
import Toggle from '../../components/ui/Toggle';
import ThemeSwatches from '../../components/ui/ThemeSwatches';
import { ListGroup, ListRow, ListValue, SectionHeader } from '../../components/ui/List';
import SoundSheet, { soundName } from '../../components/settings/SoundSheet';
import CoatSheet, { coatName } from '../../components/settings/CoatSheet';
import LogsSentSheet from '../../components/settings/LogsSentSheet';
import FeedbackSheet from '../../components/settings/FeedbackSheet';
import { SendLogsResult, sendLogs } from '../../services/crashReporting';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { useTimersStore } from '../../state/AppTimers';
import { Limits } from '../../common/settings';
import { useAppSettingsStore } from '../../state/AppSettings';
import { useNotificationChannelIdStore } from '../../state/AppNotifications';
import { CatNameMaxLength } from '../../common/mood';
import { Routes } from '../../common/Routes';
import AppVersionRow from '../../components/updates/AppVersionRow';
import { useAnalyticsStore } from '../../state/Analytics';
import { changedSettings } from '../../common/analyticsEvents';
import { track } from '../../services/analytics/analytics';
import { useExactAlarm } from '../../services/alarmPermission';
import { exactAlarmRow } from '../../common/alarmPermission';

// Current values of the settings that are reported (as changes) in anonymous usage stats (#109).
const settingsSnapshot = () => ({
  work: useTimersStore.getState().work,
  shortBreak: useTimersStore.getState().shortBreak,
  longBreak: useTimersStore.getState().longBreak,
  sessionsPerCycle: useAppSettingsStore.getState().sessionsPerCycle,
  keepScreenOn: useAppSettingsStore.getState().keepScreenOn,
  sound: useNotificationChannelIdStore.getState().notificationChannelId,
  catName: useAppSettingsStore.getState().catName,
  vibrate: useAppSettingsStore.getState().vibrate,
  autoStart: useAppSettingsStore.getState().autoStart,
  dailyGoalMin: useAppSettingsStore.getState().dailyGoalMin,
  theme: useAppSettingsStore.getState().theme,
  coat: useAppSettingsStore.getState().coat,
});
import { NavigationProps } from '../RootScreenParams';

// Step limits for the timer rows.
// Ranges come from the settings rules (#75).
export const TimerLimits = Limits;

const DebugTaps = 7;
const DebugTapWindowMs = 3000;

const About = 'Made so that while you work for the kitty grub, you still make time to play and rest. A happy cat means a happier you.';

// One scrollable, grouped settings list (UI-06). Rows for features that are not built yet
// (daily goal, auto-start, vibrate, appearance) are added with those features.
export const SettingsScreen = () => {
  const { colors, radius, spacing } = useTheme();
  const nav = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();

  const work = useTimersStore(s => s.work);
  const shortBreak = useTimersStore(s => s.shortBreak);
  const longBreak = useTimersStore(s => s.longBreak);
  const setWork = useTimersStore(s => s.setWork);
  const setShortBreak = useTimersStore(s => s.setShortBreak);
  const setLongBreak = useTimersStore(s => s.setLongBreak);
  const sessionsPerCycle = useAppSettingsStore(s => s.sessionsPerCycle);
  const setSessionsPerCycle = useAppSettingsStore(s => s.setSessionsPerCycle);
  const keepScreenOn = useAppSettingsStore(s => s.keepScreenOn);
  const setKeepScreenOn = useAppSettingsStore(s => s.setKeepScreenOn);
  const catName = useAppSettingsStore(s => s.catName);
  const setCatName = useAppSettingsStore(s => s.setCatName);
  const sound = useNotificationChannelIdStore(s => s.notificationChannelId);
  const vibrate = useAppSettingsStore(s => s.vibrate);
  const setVibrate = useAppSettingsStore(s => s.setVibrate);
  const autoStart = useAppSettingsStore(s => s.autoStart);
  const setAutoStart = useAppSettingsStore(s => s.setAutoStart);
  const dailyGoalMin = useAppSettingsStore(s => s.dailyGoalMin);
  const setDailyGoalMin = useAppSettingsStore(s => s.setDailyGoalMin);
  const theme = useAppSettingsStore(s => s.theme);
  const setTheme = useAppSettingsStore(s => s.setTheme);
  const coat = useAppSettingsStore(s => s.coat);
  const [coatSheet, setCoatSheet] = useState(false);
  const [logsResult, setLogsResult] = useState<SendLogsResult | null>(null);
  const [feedbackSheet, setFeedbackSheet] = useState(false);

  const [soundSheet, setSoundSheet] = useState(false);
  const exactAlarm = useExactAlarm();
  const exactAlarmText = exactAlarmRow(exactAlarm.state);
  const consent = useAnalyticsStore(s => s.consent);
  const setConsent = useAnalyticsStore(s => s.setConsent);

  // One event per changed setting when leaving Settings, not one per stepper tap.
  useEffect(() => {
    const before = settingsSnapshot();
    return () => changedSettings(before, settingsSnapshot()).forEach(track);
  }, []);

  // Debug opens after tapping the version row 7 times in a row (UI-06.7).
  const taps = useRef<number[]>([]);
  const onVersionTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < DebugTapWindowMs), now];
    if (taps.current.length >= DebugTaps) {
      taps.current = [];
      nav.navigate(Routes.debug);
    }
  };

  return (
    <ErrorBoundary>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Constants.statusBarHeight + spacing.s }}>
        <View style={{ paddingHorizontal: spacing.s }}>
          <ScreenHeader title="Settings" onBack={() => nav.goBack()} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.l, paddingBottom: spacing.xxl + insets.bottom }}>
          <SectionHeader title="Timer" />
          <ListGroup>
            <ListRow
              icon="clock"
              title="Focus"
              subtitle="Classic is 25"
              trailing={<Stepper label="Focus" unit="min" value={work} onChange={setWork} {...TimerLimits.work} />}
            />
            <ListRow
              icon="coffee"
              tone="break"
              title="Short break"
              subtitle="After each focus"
              trailing={<Stepper label="Short break" unit="min" value={shortBreak} onChange={setShortBreak} {...TimerLimits.shortBreak} />}
            />
            <ListRow
              icon="sofa"
              tone="break"
              title="Long break"
              subtitle={`After ${sessionsPerCycle} sessions`}
              trailing={<Stepper label="Long break" unit="min" value={longBreak} onChange={setLongBreak} {...TimerLimits.longBreak} />}
            />
            <ListRow
              icon="repeat"
              title="Sessions"
              subtitle="Before a long break"
              trailing={<Stepper label="Sessions before a long break" value={sessionsPerCycle} onChange={setSessionsPerCycle} {...TimerLimits.sessionsPerCycle} />}
            />
            <ListRow
              icon="target"
              title="Daily goal"
              subtitle="Focus time per day"
              trailing={<Stepper label="Daily goal" unit="min" value={dailyGoalMin} onChange={setDailyGoalMin} {...TimerLimits.dailyGoalMin} />}
            />
          </ListGroup>

          <SectionHeader title="Your cat" />
          <ListGroup>
            <ListRow
              icon="cat"
              title="Name"
              subtitle="Signs its lines"
              trailing={
                <TextInput
                  value={catName}
                  onChangeText={setCatName}
                  onEndEditing={() => setCatName(catName.trim())}
                  placeholder="e.g. Mochi"
                  placeholderTextColor={colors.textDisabled}
                  maxLength={CatNameMaxLength}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                  accessibilityLabel="Your cat's name"
                  style={{
                    width: 120,
                    minHeight: 44,
                    paddingHorizontal: spacing.m,
                    borderRadius: radius.l,
                    backgroundColor: colors.surfaceMuted,
                    color: colors.text,
                    fontFamily: fonts.bodyBold,
                    fontSize: 16,
                    textAlign: 'center',
                  }}
                />
              }
            />
            <ListRow
              icon="color"
              title="Coat"
              subtitle="Make it your cat"
              onPress={() => setCoatSheet(true)}
              accessibilityLabel={`Coat, ${coatName(coat)}`}
              trailing={<ListValue value={coatName(coat)} />}
            />
          </ListGroup>

          <SectionHeader title="Appearance" />
          <ListGroup>
            <ThemeSwatches value={theme} onChange={setTheme} />
          </ListGroup>

          <SectionHeader title="Behaviour" />
          <ListGroup>
            <ListRow
              icon="repeat"
              title="Auto-start next session"
              subtitle="Breaks and focus follow each other without a tap"
              trailing={<Toggle label="Auto-start next session" value={autoStart} onChange={setAutoStart} />}
            />
            <ListRow
              icon="sun"
              title="Keep screen on"
              subtitle="While the timer runs"
              trailing={<Toggle label="Keep screen on" value={keepScreenOn} onChange={setKeepScreenOn} />}
            />
          </ListGroup>

          <SectionHeader title="Alerts" />
          <ListGroup>
            <ListRow
              icon="bell"
              title="Sound"
              onPress={() => setSoundSheet(true)}
              accessibilityLabel={`Sound, ${soundName(sound)}`}
              accessibilityHint="Opens the sound picker"
              trailing={<ListValue value={soundName(sound)} />}
            />
            <ListRow
              icon="vibrate"
              title="Vibrate"
              subtitle="With the alert sound"
              trailing={<Toggle label="Vibrate" value={vibrate} onChange={setVibrate} />}
            />
            {Platform.OS === 'android' ? (
              <ListRow
                icon="clock"
                title="Ring on time"
                subtitle={exactAlarmText.subtitle}
                onPress={exactAlarmText.needsAction ? exactAlarm.open : undefined}
                accessibilityLabel={`Ring on time, ${exactAlarmText.value || 'checking'}`}
                accessibilityHint={exactAlarmText.needsAction ? 'Opens the Android setting Alarms and reminders' : undefined}
                trailing={exactAlarmText.value ? (exactAlarmText.needsAction ? <ListValue value={exactAlarmText.value} /> : <AppText variant="body" tone="muted">{exactAlarmText.value}</AppText>) : undefined}
              />
            ) : null}
          </ListGroup>

          <SectionHeader title="Privacy" />
          <ListGroup>
            <ListRow
              icon="stats"
              tone="break"
              title="Share anonymous usage stats"
              subtitle="Helps decide what to build next. No personal data."
              trailing={<Toggle label="Share anonymous usage stats" value={consent === 'granted'} onChange={value => setConsent(value ? 'granted' : 'denied')} />}
            />
          </ListGroup>

          <SectionHeader title="About" />
          <ListGroup>
            {/* Version and updates in one row; tapping it 7 times also opens the debug screen. */}
            <AppVersionRow onTap={onVersionTap} />
            <ListRow
              icon="message"
              title="Send feedback"
              subtitle="Tell the developer what to fix or add"
              onPress={() => setFeedbackSheet(true)}
              trailing={<ListValue value="" />}
            />
            <ListRow
              icon="share"
              title="Send logs to the developer"
              subtitle="Gives you a short code to quote"
              onPress={() => setLogsResult(sendLogs())}
              trailing={<ListValue value="" />}
            />
          </ListGroup>
          <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.l, marginHorizontal: spacing.l }}>
            {About}
          </AppText>
        </ScrollView>
      </View>
      <SoundSheet visible={soundSheet} onClose={() => setSoundSheet(false)} />
      <CoatSheet visible={coatSheet} onClose={() => setCoatSheet(false)} />
      <LogsSentSheet result={logsResult} onClose={() => setLogsResult(null)} />
      <FeedbackSheet visible={feedbackSheet} onClose={() => setFeedbackSheet(false)} />
    </ErrorBoundary>
  );
};
