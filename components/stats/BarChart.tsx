import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, View } from 'react-native';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { axisLabel, chartScale } from '../../services/stats/format';
import { useT } from '../../common/i18n';

export type ChartBar = {
  key: string;
  // Under the bar: "M", "T", …
  label: string;
  minutes: number;
  // Reached the daily goal (always true when there is no goal).
  goalMet: boolean;
  // "Thu · 2h 50m" and "7 sessions · goal met"
  tooltipTitle: string;
  tooltipDetail: string;
};

type BarChartProps = {
  title: string;
  subtitle?: string;
  bars: ChartBar[];
  // Dashed line; null for no goal.
  goalMinutes: number | null;
  selected: number | null;
  onSelect: (index: number | null) => void;
};

const PlotHeight = 160;
const Headroom = 56;
const AxisRow = 28;
const LabelColumn = 48;
const TooltipWidth = 176;
const TooltipHeight = 46;
const DashLength = 6;
const DashGap = 5;

// Focus time per day as bars with a goal line (UI-09.5). Tap a bar for details, tap again to close.
// Drawn with plain views: a handful of rectangles doesn't need a canvas, and every bar stays an accessible button.
const BarChart = ({ title, subtitle, bars, goalMinutes, selected, onSelect }: BarChartProps) => {
  const { colors, radius, spacing, elevation } = useTheme();
  const { t, language } = useT();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const highest = Math.max(0, ...bars.map(b => b.minutes), goalMinutes ?? 0);
  const { step, top } = chartScale(highest);
  const plotWidth = Math.max(0, width - LabelColumn);
  const columnWidth = bars.length > 0 ? plotWidth / bars.length : 0;
  const yOf = (minutes: number) => PlotHeight - (Math.min(minutes, top) / top) * PlotHeight;

  const gridValues: number[] = [];
  for (let v = step; v <= top; v += step) gridValues.push(v);
  // A goal that sits on a gridline replaces that line's label.
  const goalOnGrid = goalMinutes !== null && gridValues.includes(goalMinutes);

  const dashCount = Math.max(0, Math.floor(plotWidth / (DashLength + DashGap)));
  const selectedBar = selected !== null ? bars[selected] : undefined;

  const tooltip = () => {
    if (!selectedBar || selected === null || width === 0) return null;
    const centre = (selected + 0.5) * columnWidth;
    const left = Math.min(Math.max(centre - TooltipWidth / 2, 0), width - TooltipWidth);
    const barTop = Headroom + yOf(selectedBar.minutes);
    const topY = Math.max(0, barTop - TooltipHeight - 8);
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left, top: topY, width: TooltipWidth }}>
        <View style={{ backgroundColor: colors.text, borderRadius: radius.m, paddingVertical: spacing.s, paddingHorizontal: spacing.m, minHeight: TooltipHeight, justifyContent: 'center' }}>
          <AppText variant="statLabel" align="center" style={{ color: colors.background, fontFamily: fonts.bodySemiBold, fontSize: 15 }}>{selectedBar.tooltipTitle}</AppText>
          <AppText variant="statLabel" align="center" style={{ color: colors.textDisabled }}>{selectedBar.tooltipDetail}</AppText>
        </View>
        <View
          style={{
            alignSelf: 'flex-start',
            marginLeft: centre - left - 6,
            width: 0,
            height: 0,
            borderLeftWidth: 6,
            borderRightWidth: 6,
            borderTopWidth: 6,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderTopColor: colors.text,
          }}
        />
      </View>
    );
  };

  const legendItem = (swatch: React.ReactNode, text: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: spacing.l }}>
      {swatch}
      <AppText variant="caption" tone="muted" style={{ marginLeft: spacing.xs }}>{text}</AppText>
    </View>
  );

  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.l }, elevation.card]}>
      <AppText variant="statHeading" accessibilityRole="header">{title}</AppText>
      {subtitle ? <AppText variant="caption" tone="muted" style={{ marginTop: spacing.xs }}>{subtitle}</AppText> : null}

      <View onLayout={onLayout} style={{ height: Headroom + PlotHeight + AxisRow, marginTop: spacing.s }}>
        {width > 0 && (
          <>
            {/* gridlines and their labels */}
            {gridValues.map(v => (
              <React.Fragment key={v}>
                <View style={{ position: 'absolute', left: 0, width: plotWidth, top: Headroom + yOf(v), height: 1, backgroundColor: colors.line }} />
                {!(goalOnGrid && v === goalMinutes) && (
                  <AppText variant="statLabel" tone="muted" style={{ position: 'absolute', left: plotWidth + spacing.s, top: Headroom + yOf(v) - 9 }}>{axisLabel(v, language)}</AppText>
                )}
              </React.Fragment>
            ))}
            <View style={{ position: 'absolute', left: 0, width: plotWidth, top: Headroom + PlotHeight, height: 1.5, backgroundColor: colors.textDisabled }} />

            {/* bars */}
            <View style={{ position: 'absolute', left: 0, width: plotWidth, top: Headroom, height: PlotHeight, flexDirection: 'row', alignItems: 'flex-end' }}>
              {bars.map((bar, index) => {
                const height = (Math.min(bar.minutes, top) / top) * PlotHeight;
                const empty = bar.minutes <= 0;
                return (
                  <View key={bar.key} style={{ width: columnWidth, alignItems: 'center', justifyContent: 'flex-end' }}>
                    <View
                      style={{
                        width: Math.min(columnWidth * 0.6, 36),
                        height: empty ? 3 : Math.max(height, 4),
                        borderTopLeftRadius: 6,
                        borderTopRightRadius: 6,
                        backgroundColor: empty ? colors.line : colors.accent,
                        opacity: empty || bar.goalMet ? 1 : 0.5,
                        borderWidth: selected === index ? 2 : 0,
                        borderColor: colors.text,
                        borderBottomWidth: 0,
                      }}
                    />
                  </View>
                );
              })}
            </View>

            {/* daily goal */}
            {goalMinutes !== null && goalMinutes > 0 && goalMinutes <= top && (
              <>
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, width: plotWidth, top: Headroom + yOf(goalMinutes) - 1, height: 2, flexDirection: 'row', justifyContent: 'space-between' }}>
                  {Array.from({ length: dashCount }, (_, i) => (
                    <View key={i} style={{ width: DashLength, height: 2, backgroundColor: colors.textMuted }} />
                  ))}
                </View>
                <View style={{ position: 'absolute', left: plotWidth + spacing.s, top: Headroom + yOf(goalMinutes) - 17, width: LabelColumn - spacing.s }}>
                  <AppText variant="statLabel" style={{ fontFamily: fonts.bodySemiBold }}>{axisLabel(goalMinutes, language)}</AppText>
                  <AppText variant="statLabel" tone="muted" style={{ marginTop: -3 }}>{t('stats.chart.goal')}</AppText>
                </View>
              </>
            )}

            {/* day labels */}
            <View style={{ position: 'absolute', left: 0, width: plotWidth, top: Headroom + PlotHeight + spacing.s, flexDirection: 'row' }}>
              {bars.map(bar => (
                // Narrow columns (a month has up to 31): the label may be wider than its column, centred on it.
                <View key={bar.key} style={{ width: columnWidth, alignItems: 'center' }}>
                  <AppText variant="caption" tone="muted" align="center" numberOfLines={1} style={{ width: 40 }}>{bar.label}</AppText>
                </View>
              ))}
            </View>

            {/* tap targets, one full-height column per bar */}
            <View style={{ position: 'absolute', left: 0, top: 0, width: plotWidth, height: Headroom + PlotHeight + AxisRow, flexDirection: 'row' }}>
              {bars.map((bar, index) => (
                <Pressable
                  key={bar.key}
                  onPress={() => onSelect(selected === index ? null : index)}
                  accessibilityRole="button"
                  accessibilityLabel={`${bar.tooltipTitle}, ${bar.tooltipDetail}`}
                  accessibilityState={{ selected: selected === index }}
                  style={{ width: columnWidth }}
                />
              ))}
            </View>

            {tooltip()}
          </>
        )}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
        {goalMinutes !== null && legendItem(<View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: colors.accent }} />, t('stats.chart.legendGoalMet'))}
        {goalMinutes !== null && legendItem(<View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: colors.accent, opacity: 0.5 }} />, t('stats.chart.legendUnderGoal'))}
        {goalMinutes !== null && legendItem(<View style={{ width: 18, height: 2, backgroundColor: colors.textMuted }} />, t('stats.chart.legendDailyGoal'))}
      </View>
    </View>
  );
};

export default BarChart;
