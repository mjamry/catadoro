import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '../ui/ScreenHeader';
import Segmented, { SegmentedOption } from '../ui/Segmented';
import PeriodNav from './PeriodNav';
import HeroTotal from './HeroTotal';
import { StatTile, StatTiles } from './StatTile';
import BarChart, { ChartBar } from './BarChart';
import StatsEmpty from './StatsEmpty';
import HabitsSections from './HabitsSections';
import type { HabitsStats } from '../../services/stats/habits';
import { useTheme } from '../../theme/useTheme';
import { palette } from '../../theme/tokens';

export type StatsPeriod = 'week' | 'month' | 'year';

// Everything the stats screen shows, already calculated (see services/stats).
export type StatsViewModel = {
  // "Nov 2 – 8"
  label: string;
  isCurrent: boolean;
  focusSeconds: number;
  deltaPercent: number | null;
  // "last week"
  comparedTo: string;
  streakDays: number;
  sessionsCompleted: number;
  sessionsStarted: number;
  // null when nothing was started
  completedPercent: number | null;
  breaksTaken: number;
  breaksOffered: number;
  chartTitle: string;
  chartSubtitle: string;
  bars: ChartBar[];
  goalMinutes: number | null;
};

type StatsViewProps = {
  period: StatsPeriod;
  // null while loading; hasHistory = false shows the empty state.
  model: StatsViewModel | null;
  // Heatmap, hours and records (loaded separately); null until read.
  habits: HabitsStats | null;
  hasHistory: boolean;
  onBack: () => void;
  onPeriodChange: (period: StatsPeriod) => void;
  onPrevious: () => void;
  onNext: () => void;
};

const periods: SegmentedOption<StatsPeriod>[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

// The stats screen body: switcher, period, total, tiles and chart (UI-09).
const StatsView = ({ period, model, habits, hasHistory, onBack, onPeriodChange, onPrevious, onNext }: StatsViewProps) => {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<number | null>(null);

  // A bar selected in one week means nothing in the next.
  useEffect(() => setSelected(null), [model?.label]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Constants.statusBarHeight + spacing.s }}>
      <View style={{ paddingHorizontal: spacing.s }}>
        <ScreenHeader title="Your stats" onBack={onBack} />
      </View>
      {!hasHistory ? (
        <StatsEmpty />
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.l, paddingBottom: spacing.xxl + insets.bottom }}>
          <Segmented options={periods} value={period} onChange={onPeriodChange} />
          {model && (
            <>
              <View style={{ marginTop: spacing.m }}>
                <PeriodNav label={model.label} onPrevious={onPrevious} onNext={onNext} nextDisabled={model.isCurrent} />
              </View>
              <View style={{ marginTop: spacing.s }}>
                <HeroTotal focusSeconds={model.focusSeconds} deltaPercent={model.deltaPercent} comparedTo={model.comparedTo} />
              </View>
              <View style={{ marginTop: spacing.xl }}>
                <StatTiles>
                  <StatTile icon="flame" iconColor={colors.accent} label="Streak" value={String(model.streakDays)} suffix={model.streakDays === 1 ? 'day' : 'days'} />
                  <StatTile icon="target" iconColor={colors.accent} label="Sessions" value={String(model.sessionsCompleted)} suffix={`/ ${model.sessionsStarted} started`} />
                  <StatTile icon="circleCheck" iconColor={colors.accent} label="Completed" value={model.completedPercent === null ? '–' : String(model.completedPercent)} suffix={model.completedPercent === null ? undefined : '%'} />
                  <StatTile icon="coffee" iconColor={palette.mint} label="Breaks taken" value={String(model.breaksTaken)} suffix={`of ${model.breaksOffered}`} />
                </StatTiles>
              </View>
              <View style={{ marginTop: spacing.l }}>
                <BarChart
                  title={model.chartTitle}
                  subtitle={model.chartSubtitle}
                  bars={model.bars}
                  goalMinutes={model.goalMinutes}
                  selected={selected}
                  onSelect={setSelected}
                />
              </View>
            </>
          )}
          {habits && <HabitsSections habits={habits} />}
        </ScrollView>
      )}
    </View>
  );
};

export default StatsView;
