import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Mascot from '../mascot/Mascot';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import type { Insight } from '../../services/stats/habits';
import { useT } from '../../common/i18n';

// One sentence about your habits, said by the cat (FT-11.7).
const InsightCard = ({ insight }: { insight: Insight }) => {
  const { colors, radius, spacing, mascot } = useTheme();
  const { t } = useT();
  const lead = t(`stats.insight.${insight.daypartId}`);
  const weekday = insight.bestWeekday ? ` ${t('stats.insight.bestDay', { weekday: insight.bestWeekday })}` : '';
  const peak = { percent: insight.peakPercent, window: insight.peakWindow };
  return (
    <View
      accessible
      accessibilityLabel={`${lead} ${t('stats.insight.peakSpoken', peak)}${weekday}`}
      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accentSoft, borderRadius: radius.xl, padding: spacing.l }}
    >
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        {/* Smiling, like the coat picker (#148); it wears the coat from Settings. */}
        <Mascot width={52} face="smile" progress={0} progressColor={mascot.rim} />
      </View>
      <AppText style={{ flex: 1, marginLeft: spacing.l }}>
        <AppText style={{ fontFamily: fonts.bodySemiBold }}>{lead}</AppText>
        {` ${t('stats.insight.peak', peak)}${weekday}`}
      </AppText>
    </View>
  );
};

export default InsightCard;
