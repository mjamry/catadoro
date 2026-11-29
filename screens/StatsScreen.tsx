import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ErrorBoundary from '../ErrorBoundary';
import StatsView, { StatsPeriod, StatsViewModel } from '../components/stats/StatsView';
import { NavigationProps } from './RootScreenParams';
import { completedFocusStarts, countRecords, recordsInRange } from '../services/history/HistoryRepository';
import { addDays, dayKeysOf, nextPeriodStart, periodStart, periodStats } from '../services/stats/stats';
import { periodViewModel } from '../services/stats/viewModel';
import { track } from '../services/analytics/analytics';
import { useSettingsStore } from '../state/Settings';
import { HabitsStats, habitsStats } from '../services/stats/habits';
import { useT } from '../common/i18n';

// Streaks look this far back; a longer one is shown as this many days.
const StreakLookbackDays = 400;

type Loaded = { model: StatsViewModel; hasHistory: boolean };

// Your stats (FT-08, FT-10): reads the history for the chosen week, month or year and shows it.
export const StatsScreen = () => {
  const nav = useNavigation<NavigationProps>();
  const [period, setPeriod] = useState<StatsPeriod>('week');
  // 0 = this period, -1 = the one before, …
  const [offset, setOffset] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [habits, setHabits] = useState<HabitsStats | null>(null);
  const dailyGoalMin = useSettingsStore(s => s.dailyGoalMin);
  const { language } = useT();

  useEffect(() => { track({ name: 'stats.viewed', attributes: { period } }); }, [period]);

  // Reload whenever the screen comes into view or another period is chosen, so new sessions show up.
  useFocusEffect(useCallback(() => {
    let cancelled = false;
    (async () => {
      const now = Date.now();
      const start = periodStart(now, period, offset);
      // From one day before the previous period (a session over midnight may reach into it) to the end of this one.
      const from = addDays(periodStart(start, period, -1), -1);
      const to = nextPeriodStart(start, period);
      const [records, focusStarts, total] = await Promise.all([
        recordsInRange(from, to),
        completedFocusStarts(addDays(now, -StreakLookbackDays)),
        countRecords(),
      ]);
      if (cancelled) return;
      const goalSec = dailyGoalMin * 60;
      const stats = periodStats({ records, focusDays: dayKeysOf(focusStarts), granularity: period, start, now, goalSec, language });
      setLoaded({ model: periodViewModel(stats, goalSec, language), hasHistory: total > 0 });
    })();
    return () => { cancelled = true; };
  }, [period, offset, dailyGoalMin, language]));

  // Habits and records look at the last 12 weeks and at all time, whatever period is shown.
  useFocusEffect(useCallback(() => {
    let cancelled = false;
    (async () => {
      const now = Date.now();
      const [records, focusStarts] = await Promise.all([
        recordsInRange(0, addDays(now, 1)),
        completedFocusStarts(0),
      ]);
      if (cancelled) return;
      setHabits(habitsStats({ records, focusDays: dayKeysOf(focusStarts), now, language }));
    })();
    return () => { cancelled = true; };
  }, [language]));

  const changePeriod = (next: StatsPeriod) => {
    if (next === period) return;
    setPeriod(next);
    setOffset(0);
  };

  return (
    <ErrorBoundary>
      <StatsView
        period={period}
        model={loaded?.model ?? null}
        habits={habits}
        // Until the first read finishes, show the frame, not the empty state.
        hasHistory={loaded ? loaded.hasHistory : true}
        onBack={() => nav.goBack()}
        onPeriodChange={changePeriod}
        onPrevious={() => setOffset(o => o - 1)}
        onNext={() => setOffset(o => Math.min(0, o + 1))}
      />
    </ErrorBoundary>
  );
};

export default StatsScreen;
