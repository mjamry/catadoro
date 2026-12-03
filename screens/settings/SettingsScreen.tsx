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
import SoundSheet, { alertSoundName } from '../../components/settings/SoundSheet';
import CoatSheet, { coatName } from '../../components/settings/CoatSheet';
import LogsSentSheet from '../../components/settings/LogsSentSheet';
import FeedbackSheet from '../../components/settings/FeedbackSheet';
import CreditsSheet from '../../components/settings/CreditsSheet';
import LanguageSheet, { languageName } from '../../components/settings/LanguageSheet';
import { useT } from '../../common/i18n';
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
  language: useAppSettingsStore.getState().language,
  dailyReminder: useAppSettingsStore.getState().dailyReminder,
  reminderMin: useAppSettingsStore.getState().reminderMin,
});
import { NavigationProps } from '../RootScreenParams';
import { ReminderStepMin, reminderTimeLabel } from '../../common/reminder';

// Step limits for the timer rows.
// Ranges come from the settings rules (#75).
export const TimerLimits = Limits;

const DebugTaps = 7;
const DebugTapWindowMs = 3000;

// One scrollable, grouped settings list (UI-06). Rows for features that are not built yet
// (daily goal, auto-start, vibrate, appearance) are added with those features.
export const SettingsScreen = () => {
  const { colors, radius, spacing } = useTheme();
  const nav = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();
  const { t, language } = useT();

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
  const customSoundTitle = useNotificationChannelIdStore(s => s.customSoundTitle);
  const vibrate = useAppSettingsStore(s => s.vibrate);
  const setVibrate = useAppSettingsStore(s => s.setVibrate);
  const dailyReminder = useAppSettingsStore(s => s.dailyReminder);
  const setDailyReminder = useAppSettingsStore(s => s.setDailyReminder);
  const reminderMin = useAppSettingsStore(s => s.reminderMin);
  const setReminderMin = useAppSettingsStore(s => s.setReminderMin);
  const autoStart = useAppSettingsStore(s => s.autoStart);
  const setAutoStart = useAppSettingsStore(s => s.setAutoStart);
  const dailyGoalMin = useAppSettingsStore(s => s.dailyGoalMin);
  const setDailyGoalMin = useAppSettingsStore(s => s.setDailyGoalMin);
  const theme = useAppSettingsStore(s => s.theme);
  const setTheme = useAppSettingsStore(s => s.setTheme);
  const coat = useAppSettingsStore(s => s.coat);
  const languageSetting = useAppSettingsStore(s => s.language);
  const [languageSheet, setLanguageSheet] = useState(false);
  const [coatSheet, setCoatSheet] = useState(false);
  const [logsResult, setLogsResult] = useState<SendLogsResult | null>(null);
  const [feedbackSheet, setFeedbackSheet] = useState(false);
  const [creditsSheet, setCreditsSheet] = useState(false);

  const [soundSheet, setSoundSheet] = useState(false);
  const exactAlarm = useExactAlarm();
  const exactAlarmText = exactAlarmRow(exactAlarm.state, language);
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
    taps.current = [...taps.current.filter(tap => now - tap < DebugTapWindowMs), now];
    if (taps.current.length >= DebugTaps) {
      taps.current = [];
      nav.navigate(Routes.debug);
    }
  };

  return (
    <ErrorBoundary>
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Constants.statusBarHeight + spacing.s }}>
        <View style={{ paddingHorizontal: spacing.s }}>
          <ScreenHeader title={t('settings.title')} onBack={() => nav.goBack()} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.l, paddingBottom: spacing.xxl + insets.bottom }}>
          <SectionHeader title={t('settings.section.timer')} />
          <ListGroup>
            <ListRow
              icon="clock"
              title={t('settings.focus')}
              subtitle={t('settings.focus.subtitle')}
              trailing={<Stepper label={t('settings.focus')} unit={t('settings.unit.min')} value={work} onChange={setWork} {...TimerLimits.work} />}
            />
            <ListRow
              icon="coffee"
              tone="break"
              title={t('settings.shortBreak')}
              subtitle={t('settings.shortBreak.subtitle')}
              trailing={<Stepper label={t('settings.shortBreak')} unit={t('settings.unit.min')} value={shortBreak} onChange={setShortBreak} {...TimerLimits.shortBreak} />}
            />
            <ListRow
              icon="sofa"
              tone="break"
              title={t('settings.longBreak')}
              subtitle={t('settings.longBreak.subtitle', { count: sessionsPerCycle })}
              trailing={<Stepper label={t('settings.longBreak')} unit={t('settings.unit.min')} value={longBreak} onChange={setLongBreak} {...TimerLimits.longBreak} />}
            />
            <ListRow
              icon="repeat"
              title={t('settings.sessions')}
              subtitle={t('settings.sessions.subtitle')}
              trailing={<Stepper label={t('settings.sessions.label')} value={sessionsPerCycle} onChange={setSessionsPerCycle} {...TimerLimits.sessionsPerCycle} />}
            />
            <ListRow
              icon="target"
              title={t('settings.dailyGoal')}
              subtitle={t('settings.dailyGoal.subtitle')}
              trailing={<Stepper label={t('settings.dailyGoal')} unit={t('settings.unit.min')} value={dailyGoalMin} onChange={setDailyGoalMin} {...TimerLimits.dailyGoalMin} />}
            />
          </ListGroup>

          <SectionHeader title={t('settings.section.cat')} />
          <ListGroup>
            <ListRow
              icon="cat"
              title={t('settings.name')}
              subtitle={t('settings.name.subtitle')}
              trailing={
                <TextInput
                  value={catName}
                  onChangeText={setCatName}
                  onEndEditing={() => setCatName(catName.trim())}
                  placeholder={t('settings.name.placeholder')}
                  placeholderTextColor={colors.textDisabled}
                  maxLength={CatNameMaxLength}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                  accessibilityLabel={t('settings.name.label')}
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
              title={t('settings.coat')}
              subtitle={t('settings.coat.subtitle')}
              onPress={() => setCoatSheet(true)}
              accessibilityLabel={t('common.labelValue', { label: t('settings.coat'), value: coatName(t, coat) })}
              trailing={<ListValue value={coatName(t, coat)} />}
            />
          </ListGroup>

          <SectionHeader title={t('settings.section.appearance')} />
          <ListGroup>
            <ThemeSwatches value={theme} onChange={setTheme} />
          </ListGroup>

          <SectionHeader title={t('settings.section.behaviour')} />
          <ListGroup>
            <ListRow
              icon="repeat"
              title={t('settings.autoStart')}
              subtitle={t('settings.autoStart.subtitle')}
              trailing={<Toggle label={t('settings.autoStart')} value={autoStart} onChange={setAutoStart} />}
            />
            <ListRow
              icon="sun"
              title={t('settings.keepScreenOn')}
              subtitle={t('settings.keepScreenOn.subtitle')}
              trailing={<Toggle label={t('settings.keepScreenOn')} value={keepScreenOn} onChange={setKeepScreenOn} />}
            />
          </ListGroup>

          <SectionHeader title={t('settings.section.alerts')} />
          <ListGroup>
            <ListRow
              icon="bell"
              title={t('settings.sound')}
              onPress={() => setSoundSheet(true)}
              accessibilityLabel={t('common.labelValue', { label: t('settings.sound'), value: alertSoundName(t, sound, customSoundTitle) })}
              accessibilityHint={t('settings.sound.hint')}
              trailing={<ListValue value={alertSoundName(t, sound, customSoundTitle)} />}
            />
            <ListRow
              icon="vibrate"
              title={t('settings.vibrate')}
              subtitle={t('settings.vibrate.subtitle')}
              trailing={<Toggle label={t('settings.vibrate')} value={vibrate} onChange={setVibrate} />}
            />
            <ListRow
              icon="sun"
              title={t('settings.dailyReminder')}
              subtitle={t('settings.dailyReminder.subtitle')}
              trailing={<Toggle label={t('settings.dailyReminder')} value={dailyReminder} onChange={setDailyReminder} />}
            />
            {dailyReminder ? (
              <ListRow
                icon="clock"
                title={t('settings.reminderTime')}
                trailing={<Stepper label={t('settings.reminderTime')} value={reminderMin} onChange={setReminderMin} min={0} max={24 * 60 - ReminderStepMin} step={ReminderStepMin} format={reminderTimeLabel} />}
              />
            ) : null}
            {Platform.OS === 'android' ? (
              <ListRow
                icon="clock"
                title={t('settings.ringOnTime')}
                subtitle={exactAlarmText.subtitle}
                onPress={exactAlarmText.needsAction ? exactAlarm.open : undefined}
                accessibilityLabel={t('common.labelValue', { label: t('settings.ringOnTime'), value: exactAlarmText.value || t('settings.ringOnTime.checking') })}
                accessibilityHint={exactAlarmText.needsAction ? t('settings.ringOnTime.hint') : undefined}
                trailing={exactAlarmText.value ? (exactAlarmText.needsAction ? <ListValue value={exactAlarmText.value} /> : <AppText variant="body" tone="muted">{exactAlarmText.value}</AppText>) : undefined}
              />
            ) : null}
          </ListGroup>

          <SectionHeader title={t('settings.section.app')} />
          <ListGroup>
            <ListRow
              icon="languages"
              title={t('settings.language')}
              onPress={() => setLanguageSheet(true)}
              accessibilityLabel={t('common.labelValue', { label: t('settings.language'), value: languageName(t, languageSetting) })}
              accessibilityHint={t('settings.language.hint')}
              trailing={<ListValue value={languageName(t, languageSetting)} />}
            />
          </ListGroup>

          <SectionHeader title={t('settings.section.privacy')} />
          <ListGroup>
            <ListRow
              icon="stats"
              tone="break"
              title={t('settings.shareStats')}
              subtitle={t('settings.shareStats.subtitle')}
              trailing={<Toggle label={t('settings.shareStats')} value={consent === 'granted'} onChange={value => setConsent(value ? 'granted' : 'denied')} />}
            />
          </ListGroup>

          <SectionHeader title={t('settings.section.about')} />
          <ListGroup>
            {/* Version and updates in one row; tapping it 7 times also opens the debug screen. */}
            <AppVersionRow onTap={onVersionTap} />
            <ListRow
              icon="message"
              title={t('settings.feedback')}
              subtitle={t('settings.feedback.subtitle')}
              onPress={() => setFeedbackSheet(true)}
              trailing={<ListValue value="" />}
            />
            <ListRow
              icon="share"
              title={t('settings.sendLogs')}
              subtitle={t('settings.sendLogs.subtitle')}
              onPress={() => setLogsResult(sendLogs())}
              trailing={<ListValue value="" />}
            />
            <ListRow
              icon="info"
              title={t('settings.credits')}
              onPress={() => setCreditsSheet(true)}
              trailing={<ListValue value="" />}
            />
          </ListGroup>
          <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.l, marginHorizontal: spacing.l }}>
            {t('settings.about')}
          </AppText>
        </ScrollView>
      </View>
      <SoundSheet visible={soundSheet} onClose={() => setSoundSheet(false)} />
      <CoatSheet visible={coatSheet} onClose={() => setCoatSheet(false)} />
      <LogsSentSheet result={logsResult} onClose={() => setLogsResult(null)} />
      <FeedbackSheet visible={feedbackSheet} onClose={() => setFeedbackSheet(false)} />
      <CreditsSheet visible={creditsSheet} onClose={() => setCreditsSheet(false)} />
      <LanguageSheet visible={languageSheet} onClose={() => setLanguageSheet(false)} />
    </ErrorBoundary>
  );
};
