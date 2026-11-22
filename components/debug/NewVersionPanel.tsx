import React, { useState } from 'react';
import { Button, Text, View } from 'react-native';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { getUpdateStatus, VersionFile } from '../../common/appVersion';
import { checkForNewVersion, installedVersion } from '../../services/updates/versionCheck';
import { cancelDownload, downloadApk, installApk, openInstallPermissionSettings } from '../../services/updates/apkInstaller';

// The 1.4.0 uat APK, so the fake states can run a real download and install.
const TestApkUrl = 'https://expo.dev/artifacts/eas/yPvdmlmLgbAXeprk0V5y46bKYW7f9CmnnfFexUIN7sY.apk';

const bumpPatch = (version: string) => {
  const [major, minor, patch] = version.split('.').map(n => parseInt(n, 10) || 0);
  return `${major}.${minor}.${patch + 1}`;
};

const fakeFile = (required: boolean): VersionFile => {
  const latest = bumpPatch(installedVersion());
  return {
    latestVersion: latest,
    minVersion: required ? latest : '0.0.1',
    apkUrl: TestApkUrl,
    sizeMb: 30,
    notes: ['Fake version from the debug screen', 'Installs the 1.4.0 uat APK'],
    publishedAt: new Date().toISOString().slice(0, 10),
  };
};

// Debug tools for the new-version check and APK install (#107).
const NewVersionPanel = () => {
  const { status, file, isFake, download, lastCheckedAt, setResult, reset } = useAppUpdateStore();
  const [message, setMessage] = useState('');

  const run = async (label: string, action: () => Promise<unknown>) => {
    setMessage(`${label}…`);
    try {
      await action();
      setMessage('');
    } catch (err: any) {
      setMessage(`${label} failed: ${err?.message ?? err}`);
    }
  };

  const fake = (required: boolean) => {
    const f = fakeFile(required);
    setResult(getUpdateStatus(installedVersion(), f), f, installedVersion(), true);
  };

  const checked = lastCheckedAt ? new Date(lastCheckedAt).toLocaleTimeString() : 'never';

  return (
    <View style={{ padding: 8, gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>New APK</Text>
      <Text>{`Installed ${installedVersion()} · ${status}${isFake ? ' (fake)' : ''} · checked ${checked}`}</Text>
      {file && <Text>{`Latest ${file.latestVersion} · min ${file.minVersion} · ${file.sizeMb} MB`}</Text>}
      <Text>{`Download: ${download.state}${download.state === 'downloading' ? ` ${Math.round(download.progress * 100)}%` : ''}${download.error ? ` · ${download.error}` : ''}`}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button title="Check now" onPress={() => run('Check', async () => { reset(); await checkForNewVersion(); })} />
        <Button title="Fake available" onPress={() => fake(false)} />
        <Button title="Fake required" onPress={() => fake(true)} />
        <Button title="Reset" onPress={() => reset()} />
      </View>
      {file && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {download.state === 'downloading'
            ? <Button title="Cancel download" onPress={() => run('Cancel', cancelDownload)} />
            : <Button title="Download" onPress={() => run('Download', downloadApk)} />}
          {download.state === 'downloaded' && download.fileUri && (
            <Button title="Install" onPress={() => run('Install', () => installApk(download.fileUri!))} />
          )}
          <Button title="Install permission" onPress={() => run('Open settings', openInstallPermissionSettings)} />
        </View>
      )}
      {message !== '' && <Text>{message}</Text>}
    </View>
  );
};

export default NewVersionPanel;
