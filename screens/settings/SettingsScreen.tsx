import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ErrorBoundary from '../../ErrorBoundary';
import ScreenHeader from '../../components/ui/ScreenHeader';
import AppText from '../../components/ui/AppText';
import Stepper from '../../components/ui/Stepper';
import Toggle from '../../components/ui/Toggle';
import { ListGroup, ListRow, ListValue, SectionHeader } from '../../components/ui/List';
import SoundSheet, { soundName } from '../../components/settings/SoundSheet';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { useTimersStore } from '../../state/AppTimers';
import { Limits } from '../../common/settings';
import { useAppSettingsStore } from '../../state/AppSettings';
import { useNotificationChannelIdStore } from '../../state/AppNotifications';
import { useEnvironmentStore } from '../../state/Environment';
import { CatNameMaxLength } from '../../common/mood';
import { Routes } from '../../common/Routes';
import useUseShareLogs from '../../common/ShareLogsButton';
import { describeUpdate, getUpdateInfo } from '../../common/updateInfo';
import UpdateSettingsSection from '../../components/updates/UpdateSettingsSection';
import { useAnalyticsStore } from '../../state/Analytics';
import { changedSettings } from '../../common/analyticsEvents';
import { track } from '../../services/analytics/analytics';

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
  const share = useUseShareLogs();
  const buildType = useEnvironmentStore(s => s.buildType);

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

  const [soundSheet, setSoundSheet] = useState(false);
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

  // The version of what runs now (bumped with every OTA update, see the Versions table in the plan),
  // plus the APK underneath and when the update was published.
  const version = Constants.expoConfig?.version ?? '';
  const update = getUpdateInfo();
  const updateLine = describeUpdate(update, Application.nativeApplicationVersion ?? '?');
  // Test builds also show the channel and the start of the runtime fingerprint.
  const versionDetails = buildType !== 'PROD'
    ? [`${buildType} · ${update.channel} · runtime ${update.runtime.slice(0, 7)}`, updateLine].filter(Boolean).join('\n')
    : updateLine;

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
          </ListGroup>

          <UpdateSettingsSection />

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
            <ListRow
              icon="info"
              title={`Version ${version}`}
              subtitle={versionDetails}
              onPress={onVersionTap}
              accessibilityHint="Tap 7 times to open the debug screen"
            />
            <ListRow icon="share" title="Share logs" onPress={() => share()} trailing={<ListValue value="" />} />
          </ListGroup>
          <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.l, marginHorizontal: spacing.l }}>
            {About}
          </AppText>
        </ScrollView>
      </View>
      <SoundSheet visible={soundSheet} onClose={() => setSoundSheet(false)} />
    </ErrorBoundary>
  );
};
