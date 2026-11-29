// Number formatting for the stats screen (#86). Pure, so it can be unit tested.
import { text, type Language } from './text.ts';

// Hours and minutes of a duration, rounded to the nearest minute (59m 40s becomes 1h 00m).
export const splitDuration = (seconds: number): { hours: number; minutes: number } => {
  const total = Math.max(0, Math.round(seconds / 60));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
};

// "2h 50m", "1h 00m", "45m", "0m" (Polish: "2 h 50 min", "45 min").
export const formatDuration = (seconds: number, language: Language = 'en'): string => {
  const { hours, minutes } = splitDuration(seconds);
  if (hours === 0) return text(language, 'stats.duration.minutes', { minutes });
  return text(language, 'stats.duration.hoursMinutes', { hours, minutes: minutes.toString().padStart(2, '0') });
};

// Axis label for a value in minutes: "30m", "1h", "1h 30m" (Polish: "30 min", "1 h", "1 h 30").
export const axisLabel = (minutes: number, language: Language = 'en'): string => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return text(language, 'stats.axis.minutes', { minutes: rest });
  return rest === 0 ? text(language, 'stats.axis.hours', { hours }) : text(language, 'stats.axis.hoursMinutes', { hours, minutes: rest });
};

const AxisSteps = [15, 30, 60, 120, 180, 240, 360, 480, 720];

// Gridline spacing and top of the chart (in minutes) so that at most 3 lines are drawn.
export const chartScale = (maxMinutes: number): { step: number; top: number } => {
  const max = Math.max(maxMinutes, 1);
  const step = AxisSteps.find(s => max / s <= 3) ?? AxisSteps[AxisSteps.length - 1];
  return { step, top: step * Math.max(1, Math.ceil(max / step)) };
};
