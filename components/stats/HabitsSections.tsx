import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import { ListGroup, ListRow, SectionHeader } from '../ui/List';
import Heatmap from './Heatmap';
import HourChart from './HourChart';
import InsightCard from './InsightCard';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { formatDuration } from '../../services/stats/format';
import { HabitsStats, dateRangeLabel, dayLabel } from '../../services/stats/habits';
import { useT } from '../../common/i18n';

// Habits and records below the period charts: they always look at the last 12 weeks / all time (FT-11).
const HabitsSections = ({ habits }: { habits: HabitsStats }) => {
  const { spacing } = useTheme();
  const { t, language } = useT();
  const { longestStreak, bestDay, insight } = habits;
  const value = (text: string) => <AppText variant="statStrong" style={{ fontFamily: fonts.displayRegular, fontSize: 20 }}>{text}</AppText>;

  return (
    <View style={{ gap: spacing.l, marginTop: spacing.l }}>
      <Heatmap heatmap={habits.heatmap} />
      <HourChart hours={habits.hours} />
      {insight && <InsightCard insight={insight} />}
      {(longestStreak || bestDay) && (
        <View>
          <SectionHeader title={t('stats.records.title')} light />
          <ListGroup>
            {longestStreak && (
              <ListRow
                light
                icon="flame"
                title={t('stats.records.longestStreak')}
                subtitle={dateRangeLabel(longestStreak.start, longestStreak.end, language)}
                trailing={value(t('stats.records.days', { count: longestStreak.days }))}
              />
            )}
            {bestDay && (
              <ListRow light icon="trophy" title={t('stats.records.bestDay')} subtitle={dayLabel(bestDay.start, language)} trailing={value(formatDuration(bestDay.focusSec, language))} />
            )}
          </ListGroup>
        </View>
      )}
    </View>
  );
};

export default HabitsSections;
