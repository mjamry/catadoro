import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { formatDuration, splitDuration } from '../../services/stats/format';
import { useT } from '../../common/i18n';

type HeroTotalProps = {
  focusSeconds: number;
  // Whole percent against the previous period; null hides the pill.
  deltaPercent: number | null;
  // "focused vs. last week", shown with the change
  comparedTo: string;
  // "focused · nothing to compare with last week", shown without it
  nothingToCompare: string;
};

// Big focused time with the change against the previous period (UI-09.3).
const HeroTotal = ({ focusSeconds, deltaPercent, comparedTo, nothingToCompare }: HeroTotalProps) => {
  const { colors, spacing, radius } = useTheme();
  const { t, language } = useT();
  const { hours, minutes } = splitDuration(focusSeconds);
  const digits = { fontFamily: fonts.displayRegular, fontSize: 56, lineHeight: 64 };
  const unit = { fontFamily: fonts.displayRegular, fontSize: 24, lineHeight: 64 };
  const tone = deltaPercent !== null && deltaPercent < 0
    ? { background: colors.negativeSoft, text: colors.negative }
    : { background: colors.positiveSoft, text: colors.positive };

  return (
    <View>
      <View accessible accessibilityLabel={t('stats.hero.a11y', { duration: formatDuration(focusSeconds, language) })} style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        {hours > 0 && (
          <>
            <AppText style={digits}>{hours}</AppText>
            <AppText tone="muted" style={[unit, { marginRight: spacing.s }]}>{t('stats.hero.hoursUnit')}</AppText>
          </>
        )}
        <AppText style={digits}>{hours > 0 ? minutes.toString().padStart(2, '0') : minutes}</AppText>
        <AppText tone="muted" style={unit}>{t('stats.hero.minutesUnit')}</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs }}>
        {deltaPercent !== null && (
          <View
            accessible
            accessibilityLabel={t(deltaPercent < 0 ? 'stats.hero.deltaLess' : 'stats.hero.deltaMore', { percent: Math.abs(deltaPercent) })}
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: tone.background, borderRadius: radius.pill, paddingHorizontal: spacing.m, paddingVertical: spacing.xs, marginRight: spacing.m }}
          >
            <Icon name={deltaPercent < 0 ? 'trendDown' : 'trendUp'} size={18} color={tone.text} />
            <AppText variant="statStrong" style={{ color: tone.text, marginLeft: spacing.xs, fontFamily: fonts.bodySemiBold }}>{Math.abs(deltaPercent)}%</AppText>
          </View>
        )}
        <AppText tone="muted" variant="caption">{deltaPercent === null ? nothingToCompare : comparedTo}</AppText>
      </View>
    </View>
  );
};

export default HeroTotal;
