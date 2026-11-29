import React, { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { FirstHour, HourShares, hourLabel, hourWindowLabel } from '../../services/stats/habits';
import { useT } from '../../common/i18n';

const PlotHeight = 120;
const LabelHeight = 24;
const AxisHeight = 22;
const Gap = 3;
const AxisLabelWidth = 48;
// Wide enough for "10 am–12 pm" and "10:00–12:00" on one line.
const PeakLabelWidth = 130;
// Hours named on the axis (column index = hour - FirstHour).
const AxisHours = [6, 12, 18, 23];

// Share of focus minutes by hour, 6am to 11pm, with the best two hours highlighted (FT-11.6).
const HourChart = ({ hours }: { hours: HourShares }) => {
  const { colors, radius, spacing, elevation } = useTheme();
  const { t, language } = useT();
  const [width, setWidth] = useState(0);
  const count = hours.shares.length;
  const column = count > 0 ? (width - Gap * (count - 1)) / count : 0;
  const highest = Math.max(...hours.shares, 0.0001);
  const peak = hours.peakStartHour;
  const inPeak = (index: number) => peak !== null && (index + FirstHour === peak || index + FirstHour === peak + 1);
  const left = (index: number) => index * (column + Gap);

  const peakCentre = peak === null ? 0 : left(peak - FirstHour) + column + Gap / 2;
  const peakLabelLeft = Math.min(Math.max(peakCentre - PeakLabelWidth / 2, 0), Math.max(0, width - PeakLabelWidth));

  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.l }, elevation.card]}>
      <AppText variant="statHeading" accessibilityRole="header">{t('stats.hours.title')}</AppText>
      <AppText variant="caption" tone="muted" style={{ marginTop: spacing.xs }}>{t('stats.hours.subtitle')}</AppText>

      {peak === null ? (
        <AppText tone="muted" style={{ marginVertical: spacing.xl }}>{t('stats.hours.empty')}</AppText>
      ) : (
        <View
          accessible
          accessibilityLabel={t('stats.hours.a11y', { window: hourWindowLabel(peak, language), percent: Math.round(hours.peakShare * 100) })}
          onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
          style={{ height: LabelHeight + PlotHeight + AxisHeight, marginTop: spacing.s }}
        >
          {width > 0 && (
            <>
              <AppText variant="statLabel" align="center" numberOfLines={1} style={{ position: 'absolute', top: 0, left: peakLabelLeft, width: PeakLabelWidth, fontFamily: fonts.bodySemiBold }}>
                {hourWindowLabel(peak, language)}
              </AppText>
              <View style={{ position: 'absolute', left: 0, right: 0, top: LabelHeight, height: PlotHeight, flexDirection: 'row', alignItems: 'flex-end' }}>
                {hours.shares.map((share, index) => (
                  <View
                    key={index}
                    style={{
                      width: column,
                      marginLeft: index === 0 ? 0 : Gap,
                      height: Math.max(share / highest * PlotHeight, 3),
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                      backgroundColor: share > 0 ? colors.accent : colors.line,
                      opacity: share <= 0 || inPeak(index) ? 1 : 0.45,
                    }}
                  />
                ))}
              </View>
              <View style={{ position: 'absolute', left: 0, right: 0, top: LabelHeight + PlotHeight, height: 1.5, backgroundColor: colors.textDisabled }} />
              {AxisHours.map((hour, i) => {
                const centre = left(hour - FirstHour) + column / 2;
                const x = Math.min(Math.max(centre - AxisLabelWidth / 2, 0), width - AxisLabelWidth);
                return (
                  <AppText
                    key={hour}
                    variant="caption"
                    tone="muted"
                    align={i === 0 ? 'left' : i === AxisHours.length - 1 ? 'right' : 'center'}
                    style={{ position: 'absolute', top: LabelHeight + PlotHeight + 4, left: x, width: AxisLabelWidth }}
                  >
                    {hourLabel(hour, language)}
                  </AppText>
                );
              })}
            </>
          )}
        </View>
      )}
    </View>
  );
};

export default HourChart;
