import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Mascot from '../mascot/Mascot';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { mascotColors } from '../../theme/tokens';
import type { Insight } from '../../services/stats/habits';

// One sentence about your habits, said by the cat (FT-11.7).
const InsightCard = ({ insight }: { insight: Insight }) => {
  const { colors, radius, spacing } = useTheme();
  const weekday = insight.bestWeekday ? ` ${insight.bestWeekday}s are your power day.` : '';
  return (
    <View
      accessible
      accessibilityLabel={`${insight.daypart} are your thing. ${insight.peakPercent} percent of your focus happens ${insight.peakWindow}.${weekday}`}
      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accentSoft, borderRadius: radius.xl, padding: spacing.l }}
    >
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Mascot width={52} face="normal" progress={0} progressColor={mascotColors.rim} />
      </View>
      <AppText style={{ flex: 1, marginLeft: spacing.l }}>
        <AppText style={{ fontFamily: fonts.bodyExtraBold }}>{insight.daypart} are your thing.</AppText>
        {` ${insight.peakPercent}% of your focus happens ${insight.peakWindow}.${weekday}`}
      </AppText>
    </View>
  );
};

export default InsightCard;
