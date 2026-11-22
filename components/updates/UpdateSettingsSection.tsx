import React, { useState } from 'react';
import { ListGroup, ListRow, SectionHeader } from '../ui/List';
import { PillButton } from '../ui/Buttons';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { checkForNewVersion, installedVersion } from '../../services/updates/versionCheck';
import { track } from '../../services/analytics/analytics';

const time = (timestamp: number) => {
  const date = new Date(timestamp);
  const today = new Date().toDateString() === date.toDateString();
  const clock = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  return today ? `today, ${clock}` : `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${clock}`;
};

// Settings › App updates: a permanent place for updates, so the card can stay quiet (#108).
// Downloads only start on a tap; the sheet warns on mobile data, so there is no Wi-Fi-only setting.
const UpdateSettingsSection = () => {
  const { status, file, lastCheckedAt } = useAppUpdateStore();
  const openSheet = useUpdatePromptsStore(s => s.showSheet);
  const showSheet = () => {
    if (file) track({ name: 'update.whats_new_opened', attributes: { version: file.latestVersion, source: 'settings' } });
    openSheet();
  };
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

  const check = async () => {
    setChecking(true);
    setCheckFailed(false);
    try {
      const result = await checkForNewVersion();
      if (result === null) setCheckFailed(true);
    } catch {
      setCheckFailed(true);
    } finally {
      setChecking(false);
    }
  };

  const hasUpdate = (status === 'available' || status === 'required') && file;
  const statusRow = hasUpdate
    ? (
      <ListRow
        icon="gift"
        tone="break"
        title={status === 'required' ? 'Update needed' : 'Update available'}
        subtitle={`Version ${file.latestVersion}${file.sizeMb ? ` · ${file.sizeMb} MB` : ''}`}
        onPress={showSheet}
        trailing={<PillButton title="Update" onPress={showSheet} />}
      />
    )
    : (
      <ListRow
        icon="check"
        tone="break"
        title={status === 'upToDate' ? "You're up to date" : `Version ${installedVersion()}`}
        subtitle={status === 'upToDate' ? `Version ${installedVersion()}` : 'No newer version found yet'}
      />
    );

  const checkSubtitle = checking
    ? 'Checking…'
    : checkFailed
      ? "Couldn't check right now"
      : lastCheckedAt ? `Last checked ${time(lastCheckedAt)}` : 'Not checked yet';

  return (
    <>
      <SectionHeader title="App updates" />
      <ListGroup>
        {statusRow}
        <ListRow icon="refresh" tone="break" title="Check for updates" subtitle={checkSubtitle} onPress={checking ? undefined : check} />
      </ListGroup>
    </>
  );
};

export default UpdateSettingsSection;
