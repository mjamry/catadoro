import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { PillButton } from '../ui/Buttons';
import { useTheme } from '../../theme/useTheme';
import { useAppUpdateStore } from '../../state/AppUpdate';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { shouldShowUpdateCard } from '../../common/updatePrompt';
import { installDownloaded } from './updateFlow';
import { track } from '../../services/analytics/analytics';
import { useT, formatNumber } from '../../common/i18n';

// Quiet card on the timer screen: a new version, or a finished download (#108).
// Never during a focus session; ✕ follows the dismissal rules in common/updatePrompt.ts.
const UpdateCard = ({ phase }: { phase: string | undefined }) => {
  const { colors, radius, spacing, elevation, tileTones } = useTheme();
  const { status, file, download } = useAppUpdateStore();
  const { dismissal, loaded, dismissCard, showSheet } = useUpdatePromptsStore();
  const { t, language } = useT();

  const visible = loaded && !!file &&
    shouldShowUpdateCard({ status, latestVersion: file.latestVersion, phase, dismissal, now: Date.now() });
  const version = file?.latestVersion;
  useEffect(() => {
    if (visible && version) track({ name: 'update.card_shown', attributes: { version } });
  }, [visible, version]);
  if (!visible || !file) return null;

  const ready = download.state === 'downloaded';
  const title = ready ? t('update.card.ready') : t('update.card.title', { version: file.latestVersion });
  const subtitle = ready
    ? t('update.card.readySubtitle')
    : file.sizeMb ? t('update.card.size', { size: formatNumber(file.sizeMb, language) }) : t('update.card.newVersion');

  return (
    <View
      accessibilityRole="summary"
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderRadius: radius.xl,
          paddingVertical: spacing.s,
          paddingLeft: spacing.m,
          marginTop: spacing.m,
        },
        elevation.card,
      ]}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.l,
          backgroundColor: tileTones.break.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={ready ? 'check' : 'gift'} size={22} color={tileTones.break.icon} />
      </View>
      <View style={{ flex: 1, marginHorizontal: spacing.m }}>
        <AppText variant="bodyStrong" numberOfLines={1}>{title}</AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>{subtitle}</AppText>
      </View>
      {ready
        ? <PillButton title={t('update.install')} tone="mint" onPress={() => installDownloaded()} />
        : <PillButton
            title={t('update.card.whatsNew')}
            onPress={() => {
              track({ name: 'update.whats_new_opened', attributes: { version: file.latestVersion, source: 'card' } });
              showSheet();
            }}
          />}
      <Pressable
        onPress={() => {
          dismissCard(file.latestVersion);
          const count = useUpdatePromptsStore.getState().dismissal?.count ?? 1;
          track({ name: 'update.card_dismissed', attributes: { version: file.latestVersion, count } });
        }}
        accessibilityRole="button"
        accessibilityLabel={t('update.card.remindLater')}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="close" size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
};

export default UpdateCard;
