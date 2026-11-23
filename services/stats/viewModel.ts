import type { StatsViewModel } from '../../components/stats/StatsView';
import { formatDuration } from './format';
import { BucketStat, Granularity, PeriodStats, dayLetter, dayOfMonth, monthLetter, monthShort, weekdayName } from './stats';

const Unit: Record<Granularity, string> = { week: 'week', month: 'month', year: 'year' };

// Month bars are narrow: only some days get a number under them.
const MonthLabelDays = [1, 5, 10, 15, 20, 25, 30];

const sessionsText = (n: number) => (n === 1 ? '1 session' : `${n} sessions`);

const bar = (period: PeriodStats, bucket: BucketStat, hasGoal: boolean) => {
  const duration = bucket.focusSec > 0 ? formatDuration(bucket.focusSec) : 'no focus';
  const sessions = !bucket.elapsed
    ? 'not yet'
    : bucket.focusSec <= 0 && bucket.sessionsCompleted === 0
      ? 'no sessions'
      : sessionsText(bucket.sessionsCompleted);

  if (period.granularity === 'year') {
    const avg = bucket.elapsedDays > 0 && bucket.focusSec > 0 ? ` · avg ${formatDuration(bucket.focusSec / bucket.elapsedDays)}/day` : '';
    return {
      key: bucket.key,
      label: monthLetter(bucket.start),
      minutes: bucket.focusSec / 60,
      goalMet: true,
      tooltipTitle: `${monthShort(bucket.start)} · ${duration}`,
      tooltipDetail: `${sessions}${avg}`,
    };
  }

  const day = dayOfMonth(bucket.start);
  return {
    key: bucket.key,
    label: period.granularity === 'week' ? dayLetter(bucket.start) : MonthLabelDays.includes(day) ? String(day) : '',
    minutes: bucket.focusSec / 60,
    goalMet: bucket.goalMet,
    tooltipTitle: `${weekdayName(bucket.start)}${period.granularity === 'month' ? ` ${day}` : ''} · ${duration}`,
    tooltipDetail: hasGoal && bucket.elapsed && bucket.goalMet && bucket.focusSec > 0 ? `${sessions} · goal met` : sessions,
  };
};

// Turns a calculated week, month or year into what the stats screen shows (#87, #89).
export const periodViewModel = (period: PeriodStats, goalSec: number | null): StatsViewModel => {
  // The daily goal is for days; the year view has bars per month.
  const hasGoal = goalSec !== null && period.granularity !== 'year';
  const subtitle = [`Avg ${formatDuration(period.avgFocusSecPerDay)} / day`];
  if (hasGoal) subtitle.push(`goal met ${period.goalMetDays} of ${period.elapsedDays} days`);

  return {
    label: period.label,
    isCurrent: period.isCurrent,
    focusSeconds: period.focusSec,
    deltaPercent: period.deltaPercent,
    comparedTo: period.isCurrent ? `last ${Unit[period.granularity]}` : `the ${Unit[period.granularity]} before`,
    streakDays: period.streakDays,
    sessionsCompleted: period.sessionsCompleted,
    sessionsStarted: period.sessionsStarted,
    completedPercent: period.completedPercent,
    breaksTaken: period.breaksTaken,
    breaksOffered: period.breaksOffered,
    chartTitle: period.granularity === 'year' ? 'Focus per month' : 'Focus per day',
    chartSubtitle: subtitle.join(' · '),
    goalMinutes: hasGoal ? goalSec / 60 : null,
    bars: period.buckets.map(bucket => bar(period, bucket, hasGoal)),
  };
};
