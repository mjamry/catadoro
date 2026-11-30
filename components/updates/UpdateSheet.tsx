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
import { useT, formatNumber } from '../../common/i18n';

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
  const { t, language } = useT();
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
  const later = required ? t('update.later') : t('update.notNow');

  if (step === 'primer') {
    return (
      <BottomSheet
        visible={visible}
        onClose={hideSheet}
        title={t('update.primer.title')}
        subtitle={t('update.primer.subtitle')}
        footer={<>
          <PrimaryButton title={t('update.primer.openSettings')} onPress={onOpenSettings} />
          <GhostButton title={later} onPress={hideSheet} />
        </>}
      >
        <Tile icon="shield" />
        <View style={{ backgroundColor: colors.background, borderRadius: radius.l, paddingHorizontal: spacing.m }}>
          {[t('update.primer.step1'), t('update.primer.step2'), t('update.primer.step3')].map((text, i) => (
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
    const doneMb = file.sizeMb ? formatNumber(file.sizeMb * download.progress, language, 1, true) : null;
    return (
      <BottomSheet
        visible={visible}
        onClose={hideSheet}
        title={failed ? t('update.download.failedTitle') : t('update.download.title', { version: file.latestVersion })}
        subtitle={failed ? t('update.download.failedSubtitle') : t('update.download.subtitle')}
        footer={failed
          ? <>
              <PrimaryButton title={t('update.download.tryAgain')} onPress={runDownload} />
              <GhostButton title={later} onPress={hideSheet} />
            </>
          : <>
              <PrimaryButton title={t('update.download.hide')} onPress={hideSheet} accessibilityHint={t('update.download.hideHint')} />
              <GhostButton title={t('update.download.cancel')} onPress={onCancel} />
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
                {doneMb ? `  ${t('update.download.progress', { done: doneMb, size: formatNumber(file.sizeMb, language) })}` : ''}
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
      title={t('update.sheet.title', { version: file.latestVersion })}
      footer={<>
        <PrimaryButton title={downloaded ? t('update.install') : onMobileData ? t('update.sheet.downloadAnyway') : t('update.sheet.download')} onPress={onMain} />
        <GhostButton title={later} onPress={hideSheet} />
      </>}
    >
      <Tile icon="gift" />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.s, marginBottom: spacing.m }}>
        <Tag text={t('update.youHave', { version: runningVersion() })} />
        <Tag text={t('update.sheet.newTag', { version: file.latestVersion })} highlight />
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
        {file.sizeMb ? t('update.sheet.keepsWithSize', { size: formatNumber(file.sizeMb, language) }) : t('update.sheet.keeps')}
      </AppText>
      {onMobileData && !downloaded && (
        <AppText variant="caption" tone="accent" align="center" style={{ marginTop: spacing.xs }}>
          {file.sizeMb ? t('update.sheet.mobileDataWithSize', { size: formatNumber(file.sizeMb, language) }) : t('update.sheet.mobileData')}
        </AppText>
      )}
    </BottomSheet>
  );
};

export default UpdateSheet;
