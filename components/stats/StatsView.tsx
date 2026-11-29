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
import { useT } from '../../common/i18n';

export type StatsPeriod = 'week' | 'month' | 'year';

// Everything the stats screen shows, already calculated (see services/stats).
export type StatsViewModel = {
  // "Nov 2 – 8"
  label: string;
  isCurrent: boolean;
  focusSeconds: number;
  deltaPercent: number | null;
  // "focused vs. last week", shown with the change
  comparedTo: string;
  // "focused · nothing to compare with last week", shown without it
  nothingToCompare: string;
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

// The stats screen body: switcher, period, total, tiles and chart (UI-09).
const StatsView = ({ period, model, habits, hasHistory, onBack, onPeriodChange, onPrevious, onNext }: StatsViewProps) => {
  const { colors, spacing, tileTones } = useTheme();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<number | null>(null);
  const { t } = useT();
  const periods: SegmentedOption<StatsPeriod>[] = [
    { key: 'week', label: t('stats.period.week') },
    { key: 'month', label: t('stats.period.month') },
    { key: 'year', label: t('stats.period.year') },
  ];

  // A bar selected in one week means nothing in the next.
  useEffect(() => setSelected(null), [model?.label]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Constants.statusBarHeight + spacing.s }}>
      <View style={{ paddingHorizontal: spacing.s }}>
        <ScreenHeader title={t('stats.title')} onBack={onBack} />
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
                <HeroTotal focusSeconds={model.focusSeconds} deltaPercent={model.deltaPercent} comparedTo={model.comparedTo} nothingToCompare={model.nothingToCompare} />
              </View>
              <View style={{ marginTop: spacing.xl }}>
                <StatTiles>
                  <StatTile icon="flame" iconColor={colors.accent} label={t('stats.tile.streak')} value={String(model.streakDays)} suffix={t('stats.tile.streakUnit', { count: model.streakDays })} />
                  <StatTile icon="target" iconColor={colors.accent} label={t('stats.tile.sessions')} value={String(model.sessionsCompleted)} suffix={t('stats.tile.sessionsOf', { count: model.sessionsStarted })} />
                  <StatTile icon="circleCheck" iconColor={colors.accent} label={t('stats.tile.completed')} value={model.completedPercent === null ? '–' : String(model.completedPercent)} suffix={model.completedPercent === null ? undefined : '%'} />
                  <StatTile icon="coffee" iconColor={tileTones.break.icon} label={t('stats.tile.breaks')} value={String(model.breaksTaken)} suffix={t('stats.tile.breaksOf', { count: model.breaksOffered })} />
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
