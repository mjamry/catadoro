import type { StatsViewModel } from '../../components/stats/StatsView';
import { formatDuration } from './format';
import { WeekStats, dayLetter, weekdayName } from './stats';

// Turns the calculated week into what the stats screen shows (#87).
export const weekViewModel = (week: WeekStats, goalSec: number | null): StatsViewModel => {
  const hasGoal = goalSec !== null;
  const subtitle = [`Avg ${formatDuration(week.avgFocusSecPerDay)}`];
  if (hasGoal) subtitle.push(`goal met ${week.goalMetDays} of ${week.elapsedDays} days`);

  return {
    period: 'week',
    label: week.label,
    isCurrent: week.isCurrent,
    focusSeconds: week.focusSec,
    deltaPercent: week.deltaPercent,
    comparedTo: week.isCurrent ? 'last week' : 'the week before',
    streakDays: week.streakDays,
    sessionsCompleted: week.sessionsCompleted,
    sessionsStarted: week.sessionsStarted,
    completedPercent: week.completedPercent,
    breaksTaken: week.breaksTaken,
    breaksOffered: week.breaksOffered,
    chartTitle: 'Focus per day',
    chartSubtitle: subtitle.join(' · '),
    goalMinutes: hasGoal ? goalSec / 60 : null,
    bars: week.days.map(day => {
      const sessions = day.sessionsCompleted === 1 ? '1 session' : `${day.sessionsCompleted} sessions`;
      const detail = !day.elapsed ? 'not yet' : day.focusSec <= 0 && day.sessionsCompleted === 0 ? 'no sessions' : sessions;
      return {
        key: day.key,
        label: dayLetter(day.start),
        minutes: day.focusSec / 60,
        goalMet: day.goalMet,
        tooltipTitle: `${weekdayName(day.start)} · ${day.focusSec > 0 ? formatDuration(day.focusSec) : 'no focus'}`,
        tooltipDetail: hasGoal && day.elapsed && day.goalMet && day.focusSec > 0 ? `${detail} · goal met` : detail,
      };
    }),
  };
};
