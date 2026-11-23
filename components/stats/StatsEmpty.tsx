import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Mascot from '../mascot/Mascot';
import { useTheme } from '../../theme/useTheme';
import { mascotColors } from '../../theme/tokens';

// Shown while there is no history at all (UI-09.9).
const StatsEmpty = () => {
  const { spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingTop: spacing.xxl * 2 }}>
      <Mascot width={160} face="squint" progress={0} progressColor={mascotColors.rim} />
      <AppText variant="heading" align="center" style={{ marginTop: spacing.xl }}>No stats yet</AppText>
      <AppText tone="muted" align="center" style={{ marginTop: spacing.xs }}>Finish a focus to see stats</AppText>
    </View>
  );
};

export default StatsEmpty;
