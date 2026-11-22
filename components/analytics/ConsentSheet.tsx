import React from 'react';
import { View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { GhostButton, PrimaryButton } from '../ui/Buttons';
import { useTheme } from '../../theme/useTheme';
import { useAnalyticsStore } from '../../state/Analytics';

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

  return (
    <BottomSheet
      visible={visible}
      onClose={hideAsk}
      title="Help improve Catadoro?"
      subtitle="Share anonymous usage stats, so I know which features help and which updates work."
      footer={<>
        <PrimaryButton title="Share anonymous stats" onPress={() => setConsent('granted')} />
        <GhostButton title="No thanks" onPress={() => setConsent('denied')} />
      </>}
    >
      <View style={{ backgroundColor: colors.background, borderRadius: radius.l, padding: spacing.m }}>
        <Line ok text="Sessions started, paused and finished, and their length" />
        <Line ok text="Which settings change, and the app version" />
        <Line ok={false} text="No name, account, location or cat name" />
        <Line ok={false} text="Nothing about you or your phone that identifies you" />
      </View>
      <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.m }}>
        You can change this any time in Settings › Privacy.
      </AppText>
    </BottomSheet>
  );
};

export default ConsentSheet;
