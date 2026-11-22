import * as React from 'react';
import { Platform, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import TimerScreen from './screens/TimerScreen';
import 'react-native-gesture-handler';

import { createStackNavigator } from '@react-navigation/stack';
import { NavigationContainer } from '@react-navigation/native';
import { Routes } from './common/Routes';
import { RootScreenParams } from './screens/RootScreenParams';

import * as Notifications from 'expo-notifications';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { useAppFonts } from './theme/fonts';
import { ChannelIds, useNotificationChannelIdStore } from './state/AppNotifications';
import { NotificationChannel } from 'expo-notifications';
import { useEnvironmentStore } from './state/Environment';
import ErrorScreen from './screens/ErrorScreen';
import DebugScreen from './screens/DebugScreen';
import useLoggerService from './services/logger/LoggerService';
import { initCrashReporting, reportError, wrapRoot } from './services/crashReporting';
import { useNewVersionCheck } from './services/updates/useNewVersionCheck';

// First, so errors during start-up are reported too (#106).
initCrashReporting();

function PrepareNotificationChannels(): Promise<NotificationChannel>[]{
  let output: Promise<NotificationChannel>[] = [];
  ChannelIds.forEach((channelId) => {
    output.push(Notifications.setNotificationChannelAsync(channelId, {
      name: channelId,
      importance: Notifications.AndroidImportance.HIGH,
      sound: `${channelId}.wav`,
      vibrationPattern: [0, 255, 255, 255, 0, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }));
  })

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
    prepareNotificationsAsync();
  }, []);

  return (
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
    </Stack.Navigator>
  );
}

function App(): React.JSX.Element {
  const fontsLoaded = useAppFonts();

  // Fonts are bundled, so this only lasts a moment after the splash screen.
  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar barStyle="dark-content" />
        <AppContent />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default wrapRoot(App);