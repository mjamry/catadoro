import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../ui/AppText';
import { GhostButton, PrimaryButton } from '../ui/Buttons';
import Mascot from '../mascot/Mascot';
import { useTheme } from '../../theme/useTheme';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { track } from '../../services/analytics/analytics';
import { runningVersion } from '../../services/updates/versionCheck';
import { useT } from '../../common/i18n';

// Full screen when the installed APK is below `minVersion` in the version file (#108).
// Rare by design: only when old versions really can't work any more.
const ForcedUpdate = () => {
  const { colors, spacing, radius, tileTones, mascot } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { status, file, isFake, reset } = useAppUpdateStore();
  const openSheet = useUpdatePromptsStore(s => s.showSheet);
  const { t } = useT();
  const showSheet = () => {
    if (file) track({ name: 'update.whats_new_opened', attributes: { version: file.latestVersion, source: 'forced' } });
    openSheet();
  };

  if (status !== 'required' || !file) return null;

  return (
    <View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.background,
        paddingTop: insets.top + spacing.xxl,
        paddingBottom: insets.bottom + spacing.l,
        paddingHorizontal: spacing.xl,
        alignItems: 'center',
      }}
    >
      <Mascot width={Math.min(width * 0.6, 240)} face="sad" progress={0} progressColor={mascot.rim} />
      <AppText variant="title" align="center" accessibilityRole="header" style={{ marginTop: spacing.l }}>
        {t('update.forced.title')}
      </AppText>
      <AppText variant="body" tone="muted" align="center" style={{ marginTop: spacing.s }}>
        {t('update.forced.body')}
      </AppText>
      <View style={{ flexDirection: 'row', gap: spacing.s, marginTop: spacing.l }}>
        <View style={{ paddingHorizontal: spacing.m, minHeight: 28, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.surfaceMuted }}>
          <AppText variant="label" tone="muted">{t('update.youHave', { version: runningVersion() })}</AppText>
        </View>
        <View style={{ paddingHorizontal: spacing.m, minHeight: 28, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: tileTones.break.background }}>
          <AppText variant="label" style={{ color: tileTones.break.icon }}>{t('update.forced.needs', { version: file.minVersion })}</AppText>
        </View>
      </View>
      <View style={{ marginTop: 'auto', alignSelf: 'stretch' }}>
        <PrimaryButton title={t('update.forced.updateNow')} tone="accent" onPress={showSheet} />
        <GhostButton title={t('update.forced.whatChanged')} onPress={showSheet} />
        {/* Only for the fake state from the debug screen, which this screen would otherwise cover. */}
        {isFake && <GhostButton title="Reset fake state (debug)" onPress={reset} />}
      </View>
    </View>
  );
};

export default ForcedUpdate;
