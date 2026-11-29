import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Mascot from '../mascot/Mascot';
import { useTheme } from '../../theme/useTheme';
import { useT } from '../../common/i18n';

// Shown while there is no history at all (UI-09.9).
const StatsEmpty = () => {
  const { spacing, mascot } = useTheme();
  const { t } = useT();
  return (
    <View style={{ alignItems: 'center', paddingTop: spacing.xxl * 2 }}>
      <Mascot width={160} face="squint" progress={0} progressColor={mascot.rim} />
      <AppText variant="statHeading" align="center" style={{ marginTop: spacing.xl }}>{t('stats.empty.title')}</AppText>
      <AppText tone="muted" align="center" style={{ marginTop: spacing.xs }}>{t('stats.empty.body')}</AppText>
    </View>
  );
};

export default StatsEmpty;
