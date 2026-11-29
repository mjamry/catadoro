import React, { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import type { HeatLevel, Heatmap as HeatmapData } from '../../services/stats/habits';
import { TextKey, useT } from '../../common/i18n';

const Gap = 4;
const LabelColumn = 22;
const MonthRow = 20;
// How strong each level is drawn: the accent colour at these strengths (0 is an empty day).
const LevelOpacity: Record<HeatLevel, number> = { 0: 1, 1: 0.3, 2: 0.5, 3: 0.75, 4: 1 };
// Rows run Monday to Sunday; Monday, Wednesday and Friday get a letter (weekday 1, 3, 5).
const RowWeekdays: (number | null)[] = [1, null, 3, null, 5, null, null];

// 12 weeks × 7 days, one square per day (FT-11.5). Columns are weeks, rows Monday to Sunday.
const Heatmap = ({ heatmap }: { heatmap: HeatmapData }) => {
  const { colors, radius, spacing, elevation } = useTheme();
  const { t } = useT();
  const [width, setWidth] = useState(0);
  const columns = heatmap.weeks.length;
  const cell = columns > 0 ? Math.max(0, (width - LabelColumn - Gap * (columns - 1)) / columns) : 0;
  const summary = t('stats.heatmap.summary', { days: heatmap.daysWithFocus, count: heatmap.elapsedDays });

  const square = (level: HeatLevel, size: number) => (
    <View style={{ width: size, height: size, borderRadius: 6, backgroundColor: level === 0 ? colors.line : colors.accent, opacity: LevelOpacity[level] }} />
  );

  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.l }, elevation.card]}>
      <AppText variant="statHeading" accessibilityRole="header">{t('stats.heatmap.title')}</AppText>
      <AppText variant="caption" tone="muted" style={{ marginTop: spacing.xs }}>{t('stats.heatmap.caption', { summary, weeks: columns })}</AppText>

      <View
        accessible
        accessibilityLabel={t('stats.heatmap.a11y', { summary, weeks: columns })}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        style={{ marginTop: spacing.m }}
      >
        {width > 0 && (
          <>
            <View style={{ height: MonthRow }}>
              {heatmap.monthMarks.map(mark => (
                <AppText key={`${mark.column}-${mark.label}`} variant="statLabel" tone="muted" style={{ position: 'absolute', left: LabelColumn + mark.column * (cell + Gap), top: 0 }}>
                  {mark.label}
                </AppText>
              ))}
            </View>
            {RowWeekdays.map((weekday, row) => (
              <View key={row} style={{ flexDirection: 'row', alignItems: 'center', marginTop: row === 0 ? 0 : Gap }}>
                <AppText variant="statLabel" tone="muted" style={{ width: LabelColumn }}>{weekday === null ? '' : t(`stats.dayLetter.${weekday}` as TextKey)}</AppText>
                {heatmap.weeks.map((week, column) => {
                  const day = week[row];
                  return (
                    <View
                      key={day.key}
                      style={{
                        width: cell,
                        height: cell,
                        marginLeft: column === 0 ? 0 : Gap,
                        borderRadius: 7,
                        alignItems: 'center',
                        justifyContent: 'center',
                        // Today is outlined; days still to come are dashed and empty.
                        borderWidth: day.today ? 2 : day.future ? 1.5 : 0,
                        borderColor: day.today ? colors.text : colors.line,
                        borderStyle: day.future ? 'dashed' : 'solid',
                      }}
                    >
                      {!day.future && square(day.level, day.today ? cell - 4 : cell)}
                    </View>
                  );
                })}
              </View>
            ))}
          </>
        )}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: spacing.m }}>
        <AppText variant="caption" tone="muted">{t('stats.heatmap.less')}</AppText>
        {([0, 1, 2, 3, 4] as HeatLevel[]).map(level => (
          <View key={level} style={{ marginLeft: spacing.xs }}>{square(level, 16)}</View>
        ))}
        <AppText variant="caption" tone="muted" style={{ marginLeft: spacing.s }}>{t('stats.heatmap.more')}</AppText>
      </View>
    </View>
  );
};

export default Heatmap;
