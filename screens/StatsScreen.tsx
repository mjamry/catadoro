import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ErrorBoundary from '../ErrorBoundary';
import StatsView, { StatsViewModel } from '../components/stats/StatsView';
import { NavigationProps } from './RootScreenParams';
import { completedFocusStarts, countRecords, recordsInRange } from '../services/history/HistoryRepository';
import { addDays, dayKeysOf, weekStart, weekStats } from '../services/stats/stats';
import { weekViewModel } from '../services/stats/viewModel';
import { track } from '../services/analytics/analytics';
import { useSettingsStore } from '../state/Settings';

// Streaks look this far back; a longer one is shown as this many days.
const StreakLookbackDays = 400;

type Loaded = { model: StatsViewModel; hasHistory: boolean };

// Your stats (FT-08): reads the history for the chosen week and shows it.
export const StatsScreen = () => {
  const nav = useNavigation<NavigationProps>();
  // 0 = this week, -1 = last week, …
  const [offset, setOffset] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const dailyGoalMin = useSettingsStore(s => s.dailyGoalMin);

  useEffect(() => { track({ name: 'stats.viewed', attributes: { period: 'week' } }); }, []);

  // Reload whenever the screen comes into view or another week is chosen, so new sessions show up.
  useFocusEffect(useCallback(() => {
    let cancelled = false;
    (async () => {
      const now = Date.now();
      const start = weekStart(now, offset);
      // One day before the previous week, so a session that ran over midnight into it is included.
      const from = addDays(start, -8);
      const to = addDays(start, 7);
      const [records, focusStarts, total] = await Promise.all([
        recordsInRange(from, to),
        completedFocusStarts(addDays(now, -StreakLookbackDays)),
        countRecords(),
      ]);
      if (cancelled) return;
      const goalSec = dailyGoalMin * 60;
      const week = weekStats({ records, focusDays: dayKeysOf(focusStarts), weekStart: start, now, goalSec });
      setLoaded({ model: weekViewModel(week, goalSec), hasHistory: total > 0 });
    })();
    return () => { cancelled = true; };
  }, [offset, dailyGoalMin]));

  return (
    <ErrorBoundary>
      <StatsView
        model={loaded?.model ?? null}
        // Until the first read finishes, show the frame, not the empty state.
        hasHistory={loaded ? loaded.hasHistory : true}
        onBack={() => nav.goBack()}
        onPeriodChange={() => {}}
        onPrevious={() => setOffset(o => o - 1)}
        onNext={() => setOffset(o => Math.min(0, o + 1))}
      />
    </ErrorBoundary>
  );
};

export default StatsScreen;
