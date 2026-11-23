import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { formatDuration, splitDuration } from '../../services/stats/format';
import { palette } from '../../theme/tokens';

type HeroTotalProps = {
  focusSeconds: number;
  // Whole percent against the previous period; null hides the pill.
  deltaPercent: number | null;
  // "last week"
  comparedTo: string;
};

const DeltaUp = { background: palette.mintSoft, text: palette.mint };
const DeltaDown = { background: palette.tomatoSoft, text: palette.tomato };

// Big focused time with the change against the previous period (UI-09.3).
const HeroTotal = ({ focusSeconds, deltaPercent, comparedTo }: HeroTotalProps) => {
  const { spacing, radius } = useTheme();
  const { hours, minutes } = splitDuration(focusSeconds);
  const digits = { fontFamily: fonts.displayBold, fontSize: 56, lineHeight: 64 };
  const unit = { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 64 };
  const tone = deltaPercent !== null && deltaPercent < 0 ? DeltaDown : DeltaUp;

  return (
    <View>
      <View accessible accessibilityLabel={`Focused ${formatDuration(focusSeconds)}`} style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        {hours > 0 && (
          <>
            <AppText style={digits}>{hours}</AppText>
            <AppText tone="muted" style={[unit, { marginRight: spacing.s }]}>h</AppText>
          </>
        )}
        <AppText style={digits}>{hours > 0 ? minutes.toString().padStart(2, '0') : minutes}</AppText>
        <AppText tone="muted" style={unit}>m</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs }}>
        {deltaPercent !== null && (
          <View
            accessible
            accessibilityLabel={`${Math.abs(deltaPercent)} percent ${deltaPercent < 0 ? 'less' : 'more'}`}
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: tone.background, borderRadius: radius.pill, paddingHorizontal: spacing.m, paddingVertical: spacing.xs, marginRight: spacing.m }}
          >
            <Icon name={deltaPercent < 0 ? 'trendDown' : 'trendUp'} size={18} color={tone.text} />
            <AppText variant="bodyStrong" style={{ color: tone.text, marginLeft: spacing.xs, fontFamily: fonts.bodyExtraBold }}>{Math.abs(deltaPercent)}%</AppText>
          </View>
        )}
        <AppText tone="muted" variant="caption">{deltaPercent === null ? `focused · nothing to compare with ${comparedTo}` : `focused vs. ${comparedTo}`}</AppText>
      </View>
    </View>
  );
};

export default HeroTotal;
