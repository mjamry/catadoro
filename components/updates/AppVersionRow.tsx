import React, { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { ListRow } from '../ui/List';
import { PillButton } from '../ui/Buttons';
import { useTheme } from '../../theme/useTheme';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { checkForNewVersion } from '../../services/updates/versionCheck';
import { getUpdateInfo } from '../../common/updateInfo';
import { track } from '../../services/analytics/analytics';

type CheckState = 'idle' | 'checking' | 'upToDate' | 'restartReady' | 'failed';

const dateTime = (date: Date) => {
  const day = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${day}, ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
};

// Downloads the newest OTA update for this build's channel, if there is one. Returns true when one is ready.
const fetchOtaUpdate = async (): Promise<boolean> => {
  if (!Updates.isEnabled) return false;
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return false;
  const result = await Updates.fetchUpdateAsync();
  return result.isNew;
};

// The one place in Settings for the app version and updates (#108).
// Shows the version the user is running; a tap checks for both kinds of updates:
// OTA updates (ready after a restart) and new APKs (installed through the update sheet).
// APK version, channel and runtime are on the Debug screen only.
const AppVersionRow = ({ onTap }: { onTap?: () => void }) => {
  const { colors } = useTheme();
  const { status, file } = useAppUpdateStore();
  const showSheet = useUpdatePromptsStore(s => s.showSheet);
  const [state, setState] = useState<CheckState>('idle');

  const version = Constants.expoConfig?.version ?? '';
  const update = getUpdateInfo();
  const newApk = (status === 'available' || status === 'required') && file ? file : null;

  const check = async () => {
    onTap?.();
    if (state === 'checking') return;
    setState('checking');
    try {
      const [otaReady, apk] = await Promise.all([
        fetchOtaUpdate(),
        checkForNewVersion().catch(() => null),
      ]);
      if (otaReady) setState('restartReady');
      else if (apk === null && Updates.isEnabled) setState('failed');
      else setState('upToDate');
    } catch {
      setState('failed');
    }
  };

  const openSheet = () => {
    if (newApk) track({ name: 'update.whats_new_opened', attributes: { version: newApk.latestVersion, source: 'settings' } });
    showSheet();
  };

  // A new APK matters most, then an OTA update waiting for a restart.
  let subtitle: string;
  let trailing: React.ReactNode = null;
  if (newApk) {
    subtitle = `Version ${newApk.latestVersion} is available${newApk.sizeMb ? ` · ${newApk.sizeMb} MB` : ''}`;
    trailing = <PillButton title="Update" onPress={openSheet} />;
  } else if (state === 'restartReady') {
    subtitle = 'Update downloaded · restart to use it';
    trailing = <PillButton title="Restart" tone="mint" onPress={() => Updates.reloadAsync()} />;
  } else if (state === 'checking') {
    subtitle = 'Checking for updates…';
    trailing = <ActivityIndicator color={colors.textMuted} />;
  } else if (state === 'failed') {
    subtitle = "Couldn't check right now · tap to try again";
  } else if (state === 'upToDate') {
    subtitle = 'Up to date';
  } else {
    subtitle = update.createdAt ? `Updated ${dateTime(update.createdAt)} · tap to check` : 'Tap to check for updates';
  }

  return (
    <ListRow
      icon={newApk || state === 'restartReady' ? 'gift' : 'info'}
      tone={newApk || state === 'restartReady' ? 'break' : 'focus'}
      title={`Catadoro ${version}`}
      subtitle={subtitle}
      onPress={check}
      accessibilityLabel={`Catadoro version ${version}. ${subtitle}`}
      accessibilityHint="Checks for updates"
      trailing={trailing}
    />
  );
};

export default AppVersionRow;
