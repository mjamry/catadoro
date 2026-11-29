import React from 'react';
import { View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { GhostButton, PrimaryButton } from '../ui/Buttons';
import { useTheme } from '../../theme/useTheme';
import { useAnalyticsStore } from '../../state/Analytics';
import { useT } from '../../common/i18n';

const Line = ({ ok, text }: { ok: boolean; text: string }) => {
  const { colors, spacing, tileTones } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: spacing.xs }}>
      <View style={{ marginTop: 2, marginRight: spacing.s }}>
        <Icon name={ok ? 'check' : 'close'} size={18} color={ok ? tileTones.break.icon : colors.textMuted} />
      </View>
      <AppText variant="body" style={{ flex: 1 }}>{text}</AppText>
    </View>
  );
};

// One-time question after the first finished focus session (#109). "No thanks" is as easy as yes,
// and the answer can be changed any time in Settings › Privacy.
const ConsentSheet = () => {
  const { colors, radius, spacing } = useTheme();
  const visible = useAnalyticsStore(s => s.askVisible);
  const setConsent = useAnalyticsStore(s => s.setConsent);
  const hideAsk = useAnalyticsStore(s => s.hideAsk);
  const { t } = useT();

  return (
    <BottomSheet
      visible={visible}
      onClose={hideAsk}
      title={t('settings.consent.title')}
      subtitle={t('settings.consent.subtitle')}
      footer={<>
        <PrimaryButton title={t('settings.consent.yes')} onPress={() => setConsent('granted')} />
        <GhostButton title={t('settings.consent.no')} onPress={() => setConsent('denied')} />
      </>}
    >
      <View style={{ backgroundColor: colors.background, borderRadius: radius.l, padding: spacing.m }}>
        <Line ok text={t('settings.consent.sessions')} />
        <Line ok text={t('settings.consent.settings')} />
        <Line ok={false} text={t('settings.consent.noName')} />
        <Line ok={false} text={t('settings.consent.noIdentity')} />
      </View>
      <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.m }}>
        {t('settings.consent.change')}
      </AppText>
    </BottomSheet>
  );
};

export default ConsentSheet;
