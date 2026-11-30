import { useEffect, useState } from 'react';
import { completedFocusStarts } from '../services/history/HistoryRepository';
import { currentStreak, dayKeysOf, startOfDay, addDays } from '../services/stats/stats';
import { useCatEventStore } from './CatEvents';

// Today's completed focus sessions and the streak, for the cat's situational lines (#136).
// Read from the history on start and again after every finished focus.
export const useFocusDays = () => {
  const [days, setDays] = useState({ focusToday: 0, streakDays: 0 });
  const focusEnds = useCatEventStore(s => (s.event?.type === 'focusEnd' ? s.seq : 0));

  useEffect(() => {
    let active = true;
    const now = Date.now();
    completedFocusStarts(addDays(startOfDay(now), -400)).then(starts => {
      if (!active) return;
      const today = startOfDay(now);
      setDays({
        focusToday: starts.filter(start => start >= today).length,
        streakDays: currentStreak(dayKeysOf(starts), now),
      });
    });
    return () => {
      active = false;
    };
  }, [focusEnds]);

  return days;
};
