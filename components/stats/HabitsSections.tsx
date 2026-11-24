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

// Habits and records below the period charts: they always look at the last 12 weeks / all time (FT-11).
const HabitsSections = ({ habits }: { habits: HabitsStats }) => {
  const { spacing } = useTheme();
  const { longestStreak, bestDay, insight } = habits;
  const value = (text: string) => <AppText variant="statStrong" style={{ fontFamily: fonts.displayRegular, fontSize: 20 }}>{text}</AppText>;

  return (
    <View style={{ gap: spacing.l, marginTop: spacing.l }}>
      <Heatmap heatmap={habits.heatmap} />
      <HourChart hours={habits.hours} />
      {insight && <InsightCard insight={insight} />}
      {(longestStreak || bestDay) && (
        <View>
          <SectionHeader title="Records" light />
          <ListGroup>
            {longestStreak && (
              <ListRow
                light
                icon="flame"
                title="Longest streak"
                subtitle={dateRangeLabel(longestStreak.start, longestStreak.end)}
                trailing={value(`${longestStreak.days} ${longestStreak.days === 1 ? 'day' : 'days'}`)}
              />
            )}
            {bestDay && (
              <ListRow light icon="trophy" title="Best day" subtitle={dayLabel(bestDay.start)} trailing={value(formatDuration(bestDay.focusSec))} />
            )}
          </ListGroup>
        </View>
      )}
    </View>
  );
};

export default HabitsSections;
