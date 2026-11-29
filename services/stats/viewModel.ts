import type { StatsViewModel } from '../../components/stats/StatsView';
import { formatDuration } from './format.ts';
import { type BucketStat, type PeriodStats, dayLetter, dayOfMonth, monthLetter, monthShort, weekdayName } from './stats.ts';
import { text, type Language } from './text.ts';

// Month bars are narrow: only some days get a number under them.
const MonthLabelDays = [1, 5, 10, 15, 20, 25, 30];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const bar = (period: PeriodStats, bucket: BucketStat, hasGoal: boolean, language: Language) => {
  const duration = bucket.focusSec > 0 ? formatDuration(bucket.focusSec, language) : text(language, 'stats.bar.noFocus');
  const sessions = !bucket.elapsed
    ? text(language, 'stats.bar.notYet')
    : bucket.focusSec <= 0 && bucket.sessionsCompleted === 0
      ? text(language, 'stats.bar.noSessions')
      : text(language, 'stats.bar.sessions', { count: bucket.sessionsCompleted });

  if (period.granularity === 'year') {
    const withAvg = bucket.elapsedDays > 0 && bucket.focusSec > 0;
    return {
      key: bucket.key,
      label: monthLetter(bucket.start, language),
      minutes: bucket.focusSec / 60,
      goalMet: true,
      tooltipTitle: text(language, 'stats.bar.title', { name: capitalize(monthShort(bucket.start, language)), duration }),
      tooltipDetail: withAvg
        ? text(language, 'stats.bar.withAvg', { sessions, duration: formatDuration(bucket.focusSec / bucket.elapsedDays, language) })
        : sessions,
    };
  }

  const day = dayOfMonth(bucket.start);
  const weekday = weekdayName(bucket.start, language);
  return {
    key: bucket.key,
    label: period.granularity === 'week' ? dayLetter(bucket.start, language) : MonthLabelDays.includes(day) ? String(day) : '',
    minutes: bucket.focusSec / 60,
    goalMet: bucket.goalMet,
    tooltipTitle: period.granularity === 'month'
      ? text(language, 'stats.bar.titleDay', { weekday, day, duration })
      : text(language, 'stats.bar.title', { name: weekday, duration }),
    tooltipDetail: hasGoal && bucket.elapsed && bucket.goalMet && bucket.focusSec > 0 ? text(language, 'stats.bar.withGoal', { sessions }) : sessions,
  };
};

// Turns a calculated week, month or year into what the stats screen shows (#87, #89).
export const periodViewModel = (period: PeriodStats, goalSec: number | null, language: Language = 'en'): StatsViewModel => {
  // The daily goal is for days; the year view has bars per month.
  const hasGoal = goalSec !== null && period.granularity !== 'year';
  const subtitle = [text(language, 'stats.chart.avgPerDay', { duration: formatDuration(period.avgFocusSecPerDay, language) })];
  if (hasGoal) subtitle.push(text(language, 'stats.chart.goalDays', { met: period.goalMetDays, count: period.elapsedDays }));
  const when = period.isCurrent ? 'current' : 'past';

  return {
    label: period.label,
    isCurrent: period.isCurrent,
    focusSeconds: period.focusSec,
    deltaPercent: period.deltaPercent,
    comparedTo: text(language, `stats.compare.${period.granularity}.${when}`),
    nothingToCompare: text(language, `stats.compareNone.${period.granularity}.${when}`),
    streakDays: period.streakDays,
    sessionsCompleted: period.sessionsCompleted,
    sessionsStarted: period.sessionsStarted,
    completedPercent: period.completedPercent,
    breaksTaken: period.breaksTaken,
    breaksOffered: period.breaksOffered,
    chartTitle: text(language, period.granularity === 'year' ? 'stats.chart.perMonth' : 'stats.chart.perDay'),
    chartSubtitle: subtitle.join(' · '),
    goalMinutes: hasGoal ? goalSec / 60 : null,
    bars: period.buckets.map(bucket => bar(period, bucket, hasGoal, language)),
  };
};
