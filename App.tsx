import * as React from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import TimerScreen from './screens/TimerScreen';
import 'react-native-gesture-handler';

import { createStackNavigator } from '@react-navigation/stack';
import { DefaultTheme, NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import SystemBars from './components/ui/SystemBars';
import { useTheme } from './theme/useTheme';
import { Routes } from './common/Routes';
import { RootScreenParams } from './screens/RootScreenParams';

import * as Notifications from 'expo-notifications';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { useAppFonts } from './theme/fonts';
import { useSettingsStore } from './state/Settings';
import { syncColorScheme } from './theme/colorScheme';
import { ChannelIds, useNotificationChannelIdStore } from './state/AppNotifications';
import { NotificationChannel } from 'expo-notifications';
import { useEnvironmentStore } from './state/Environment';
import ErrorScreen from './screens/ErrorScreen';
import DebugScreen from './screens/DebugScreen';
import StatsScreen from './screens/StatsScreen';
import useLoggerService from './services/logger/LoggerService';
import { initCrashReporting, registerNavigation, reportError, wrapRoot } from './services/crashReporting';
import { initAnalytics, track } from './services/analytics/analytics';
import { reportUpdateHealth } from './services/updateHealth';
import ConsentSheet from './components/analytics/ConsentSheet';
import { useNewVersionCheck } from './services/updates/useNewVersionCheck';
import UpdateSheet from './components/updates/UpdateSheet';
import ForcedUpdate from './components/updates/ForcedUpdate';
import { UpdateChannelId } from './components/updates/updateFlow';
import { alertChannelId, soundName } from './common/settings';
import { initDailyReminder, ReminderChannelId } from './services/dailyReminder';
import { currentLanguage, t, useT } from './common/i18n';

// Already started in index.js before the app code loaded (#133); kept for safety, it runs once.
initCrashReporting();
// Anonymous usage stats, off until the user agrees (#109).
initAnalytics();

function PrepareNotificationChannels(): Promise<NotificationChannel>[]{
  let output: Promise<NotificationChannel>[] = [];
  // Two channels per sound (#84): the original id vibrates, the _novibrate variant doesn't.
  ChannelIds.forEach((channelId) => {
    output.push(Notifications.setNotificationChannelAsync(channelId, {
      name: soundName(channelId, currentLanguage()),
      importance: Notifications.AndroidImportance.HIGH,
      sound: `${channelId}.wav`,
      vibrationPattern: [0, 255, 255, 255, 0, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }));
    output.push(Notifications.setNotificationChannelAsync(alertChannelId(channelId, false), {
      name: t('notify.channel.noVibration', { sound: soundName(channelId, currentLanguage()) }),
      importance: Notifications.AndroidImportance.HIGH,
      sound: `${channelId}.wav`,
      enableVibrate: false,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }));
  })

  // Quiet channel for "update ready" (#108).
  output.push(Notifications.setNotificationChannelAsync(UpdateChannelId, {
    name: t('notify.channel.updates'),
    importance: Notifications.AndroidImportance.DEFAULT,
  }));

  // Daily reminder (#58): a normal notification, not an alarm.
  output.push(Notifications.setNotificationChannelAsync(ReminderChannelId, {
    name: t('notify.channel.reminder'),
    importance: Notifications.AndroidImportance.DEFAULT,
  }));

  return output;
}

// Local notifications only: channels on Android, then the permission prompt (Android 13+).
async function prepareNotificationsAsync() {
  if (Platform.OS === 'android') {
    await Promise.all(PrepareNotificationChannels());
  }

  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    await Notifications.requestPermissionsAsync();
  }
}

// Use config for this
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Handle JS errors: report them, but keep the app running as before (replaces Sentry's own handler).
ErrorUtils.setGlobalHandler((error, isFatal) => {
  console.log('JS Error handler', isFatal, error);
  reportError(error, { isFatal, source: 'globalHandler' });
});

const Stack = createStackNavigator<RootScreenParams, undefined>();

function AppContent() {
  const log = useLoggerService('App');

  const buildType = useEnvironmentStore(s => s.buildType);
  useNewVersionCheck();
  React.useEffect(() => {
    log.debug(`Build Type: ${buildType}`, buildType, process.env);
    // The daily reminder (#58) needs its channel first.
    prepareNotificationsAsync().finally(initDailyReminder);
    track({ name: 'app.open' });
    // A rolled-back OTA update or other expo-updates errors go to Sentry once (#133).
    reportUpdateHealth().catch(() => undefined);
  }, []);

  // Channel names show in Android's notification settings: renamed when the app language changes (#129).
  const { language } = useT();
  const channelsLanguage = React.useRef(language);
  React.useEffect(() => {
    if (channelsLanguage.current === language || Platform.OS !== 'android') return;
    channelsLanguage.current = language;
    Promise.all(PrepareNotificationChannels()).catch(err => log.warning('Notification channels not renamed', err?.message));
  }, [language]);

  return (
    <>
    <Stack.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}
      initialRouteName={Routes.home}
      >
      <Stack.Screen
        name={Routes.home}
        component={TimerScreen}
      />
      <Stack.Screen
        name={Routes.settings}
        component={SettingsScreen}
      />
      <Stack.Screen
        name={Routes.error}
        component={ErrorScreen}
      />
      <Stack.Screen
        name={Routes.debug}
        component={DebugScreen}
      />
      <Stack.Screen
        name={Routes.stats}
        component={StatsScreen}
      />
    </Stack.Navigator>
    {/* Above every screen: the forced update screen and the update sheet (#108). */}
    <ForcedUpdate />
    <UpdateSheet />
    <ConsentSheet />
    </>
  );
}

// Settings are read synchronously, so the chosen light/dark mode is set before the first screen.
syncColorScheme();

function App(): React.JSX.Element {
  const fontsLoaded = useAppFonts();
  // Settings load synchronously; only the one-time move from the old storage takes a moment (#75).
  const settingsReady = useSettingsStore(s => s.ready);
  const { colors, isNight } = useTheme();
  const navigationRef = useNavigationContainerRef();
  // Navigation's own backgrounds follow the theme too.
  const navigationTheme = {
    ...DefaultTheme,
    dark: isNight,
    colors: { ...DefaultTheme.colors, background: colors.background, card: colors.surface, text: colors.text, border: colors.line, primary: colors.accent },
  };

  // Fonts are bundled, so this only lasts a moment after the splash screen.
  if (!fontsLoaded || !settingsReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef} theme={navigationTheme} onReady={() => registerNavigation(navigationRef)}>
        <SystemBars />
        <AppContent />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default wrapRoot(App);