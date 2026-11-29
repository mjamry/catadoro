import React, { useEffect, useState } from 'react';
import { AppState as RNAppState, View } from 'react-native';
import { NetworkStateType, useNetworkState } from 'expo-network';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Icon, { IconName } from '../ui/Icon';
import { GhostButton, PrimaryButton } from '../ui/Buttons';
import { useTheme } from '../../theme/useTheme';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { cancelDownload } from '../../services/updates/apkInstaller';
import { SheetStep, installDownloaded, nextStepFor, openPermissionAndDownload, startDownload } from './updateFlow';
import { track } from '../../services/analytics/analytics';
import { runningVersion } from '../../services/updates/versionCheck';

const Tile = ({ icon }: { icon: IconName }) => {
  const { radius, spacing, tileTones } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'center',
        width: 64,
        height: 64,
        borderRadius: radius.xl,
        backgroundColor: tileTones.break.background,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.m,
      }}
    >
      <Icon name={icon} size={32} color={tileTones.break.icon} />
    </View>
  );
};

const Tag = ({ text, highlight }: { text: string; highlight?: boolean }) => {
  const { colors, radius, spacing, tileTones } = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: spacing.m,
        minHeight: 28,
        justifyContent: 'center',
        borderRadius: radius.pill,
        backgroundColor: highlight ? tileTones.break.background : colors.surfaceMuted,
      }}
    >
      <AppText variant="label" style={{ color: highlight ? tileTones.break.icon : colors.textMuted }}>{text}</AppText>
    </View>
  );
};

// What's new → permission primer (first time only) → download progress → installer (#108).
const UpdateSheet = () => {
  const { colors, radius, spacing, tileTones } = useTheme();
  const visible = useUpdatePromptsStore(s => s.sheetVisible);
  const hideSheet = useUpdatePromptsStore(s => s.hideSheet);
  const { file, download, status } = useAppUpdateStore();
  const [step, setStep] = useState<SheetStep>('whatsNew');
  // Downloads only start on a tap, so instead of a Wi-Fi-only setting the sheet says when it would use mobile data.
  const onMobileData = useNetworkState().type === NetworkStateType.CELLULAR;

  // Every opening starts from what is actually going on.
  useEffect(() => {
    if (!visible) return;
    const s = useAppUpdateStore.getState().download.state;
    setStep(s === 'downloading' ? 'downloading' : s === 'failed' ? 'failed' : 'whatsNew');
  }, [visible]);

  // Back from Android settings (or the background) with the download finished: install now.
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', async next => {
      if (next !== 'active' || !useUpdatePromptsStore.getState().sheetVisible) return;
      if (useAppUpdateStore.getState().download.state === 'downloaded') {
        await installDownloaded();
        hideSheet();
      }
    });
    return () => sub.remove();
  }, []);

  if (!file) return null;

  const runDownload = async () => {
    setStep('downloading');
    track({ name: 'update.download_started', attributes: { version: file.latestVersion, mobileData: onMobileData } });
    const next = await startDownload();
    if (next !== 'done') setStep(next);
  };

  const onMain = async () => {
    const next = nextStepFor();
    if (next === 'install') {
      await installDownloaded();
      hideSheet();
    } else if (next === 'primer') {
      setStep('primer');
    } else {
      runDownload();
    }
  };

  const onOpenSettings = async () => {
    runDownload();
    await openPermissionAndDownload();
  };

  const onCancel = async () => {
    await cancelDownload();
    hideSheet();
  };

  const required = status === 'required';
  const later = required ? 'Later' : 'Not now';

  if (step === 'primer') {
    return (
      <BottomSheet
        visible={visible}
        onClose={hideSheet}
        title="One quick step, only once"
        subtitle="Catadoro isn't on Google Play yet, so Android asks you to allow updates from this app."
        footer={<>
          <PrimaryButton title="Open settings" onPress={onOpenSettings} />
          <GhostButton title={later} onPress={hideSheet} />
        </>}
      >
        <Tile icon="shield" />
        <View style={{ backgroundColor: colors.background, borderRadius: radius.l, paddingHorizontal: spacing.m }}>
          {['Tap Open settings', 'Turn on "Allow from this source"', 'Come back here. The install starts.'].map((text, i) => (
            <View key={text} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.m, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginRight: spacing.m }}>
                <AppText variant="label" style={{ color: colors.surface }}>{i + 1}</AppText>
              </View>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>{text}</AppText>
            </View>
          ))}
        </View>
      </BottomSheet>
    );
  }

  if (step === 'downloading' || step === 'failed') {
    const failed = step === 'failed';
    const percent = Math.round(download.progress * 100);
    const doneMb = file.sizeMb ? (file.sizeMb * download.progress).toFixed(1) : null;
    return (
      <BottomSheet
        visible={visible}
        onClose={hideSheet}
        title={failed ? "Download didn't finish" : `Downloading ${file.latestVersion}`}
        subtitle={failed ? 'Check your connection and try again.' : "Keep using the app. We'll tell you when it's ready."}
        footer={failed
          ? <>
              <PrimaryButton title="Try again" onPress={runDownload} />
              <GhostButton title={later} onPress={hideSheet} />
            </>
          : <>
              <PrimaryButton title="Hide" onPress={hideSheet} accessibilityHint="The download continues in the background" />
              <GhostButton title="Cancel download" onPress={onCancel} />
            </>}
      >
        <Tile icon={failed ? 'refresh' : 'download'} />
        {!failed && (
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
            <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.surfaceMuted, overflow: 'hidden' }}>
              <View style={{ width: `${percent}%`, height: '100%', borderRadius: 6, backgroundColor: tileTones.break.icon }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.s }}>
              <AppText variant="caption" tone="muted">
                <AppText variant="bodyStrong">{percent}%</AppText>
                {doneMb ? `  ${doneMb} of ${file.sizeMb} MB` : ''}
              </AppText>
            </View>
          </View>
        )}
      </BottomSheet>
    );
  }

  const downloaded = download.state === 'downloaded';
  return (
    <BottomSheet
      visible={visible}
      onClose={hideSheet}
      title={`Catadoro ${file.latestVersion} is here`}
      footer={<>
        <PrimaryButton title={downloaded ? 'Install' : onMobileData ? 'Download anyway' : 'Download update'} onPress={onMain} />
        <GhostButton title={later} onPress={hideSheet} />
      </>}
    >
      <Tile icon="gift" />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.s, marginBottom: spacing.m }}>
        <Tag text={`You have ${runningVersion()}`} />
        <Tag text={`New ${file.latestVersion}`} highlight />
      </View>
      {file.notes.length > 0 && (
        <View style={{ backgroundColor: colors.background, borderRadius: radius.l, paddingHorizontal: spacing.m }}>
          {file.notes.map((note, i) => (
            <View key={note} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: spacing.s, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
              <View style={{ marginTop: 2, marginRight: spacing.s }}>
                <Icon name="check" size={18} color={tileTones.break.icon} />
              </View>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>{note}</AppText>
            </View>
          ))}
        </View>
      )}
      <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.m }}>
        {`${file.sizeMb ? `${file.sizeMb} MB · ` : ''}your settings and stats stay`}
      </AppText>
      {onMobileData && !downloaded && (
        <AppText variant="caption" tone="accent" align="center" style={{ marginTop: spacing.xs }}>
          {`You're on mobile data${file.sizeMb ? `: this uses about ${file.sizeMb} MB` : ''}. Wi-Fi is cheaper.`}
        </AppText>
      )}
    </BottomSheet>
  );
};

export default UpdateSheet;
