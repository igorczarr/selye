import {
  calculateDailyStreak,
  calculateWeeklyStreak,
} from "../consistency/streak-calculator";
import { getDayOfYear, getTotalDaysInYear } from "../editorial/daily-quotes";

export interface HeatmapDayCell {
  dateStr: string;
  active: boolean;
  isToday: boolean;
}

export interface AnnualConsistencySummary {
  year: number;
  activeDaysInYear: number;
  totalDaysInYear: number;
  dayOfYear: number;
  yearProgressPercent: number;
  currentDailyStreak: number;
  bestDailyStreak: number;
  currentWeeklyStreak: number;
  bestWeeklyStreak: number;
  last84DaysHeatmap: HeatmapDayCell[];
}

function shiftUtcDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().split("T")[0];
}

export function buildAnnualConsistencySummary(
  rawDates: readonly string[],
  targetDaysPerWeek: number,
  todayStr: string
): AnnualConsistencySummary {
  const safeToday = /^\d{4}-\d{2}-\d{2}$/.test(todayStr)
    ? todayStr
    : new Date().toISOString().split("T")[0];
  const refDate = new Date(`${safeToday}T12:00:00Z`);
  const year = refDate.getUTCFullYear();
  const totalDaysInYear = getTotalDaysInYear(year);
  const dayOfYear = getDayOfYear(refDate).dayOfYear;

  const uniqueSet = new Set<string>();
  for (const d of rawDates) {
    const clean = String(d).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      uniqueSet.add(clean);
    }
  }

  const uniqueAsc = Array.from(uniqueSet).sort();
  const uniqueDesc = [...uniqueAsc].reverse();
  const yearPrefix = `${year}-`;
  const activeDaysInYear = uniqueAsc.filter((d) => d.startsWith(yearPrefix)).length;

  const daily = calculateDailyStreak(uniqueDesc, safeToday);
  const weekly = calculateWeeklyStreak(
    uniqueAsc,
    Math.max(1, Math.min(7, targetDaysPerWeek || 3)),
    safeToday
  );

  const last84DaysHeatmap: HeatmapDayCell[] = [];
  for (let i = 83; i >= 0; i -= 1) {
    const dateStr = shiftUtcDate(safeToday, -i);
    last84DaysHeatmap.push({
      dateStr,
      active: uniqueSet.has(dateStr),
      isToday: i === 0,
    });
  }

  return {
    year,
    activeDaysInYear,
    totalDaysInYear,
    dayOfYear,
    yearProgressPercent: Math.min(100, Math.round((activeDaysInYear / totalDaysInYear) * 100)),
    currentDailyStreak: daily.current,
    bestDailyStreak: daily.best,
    currentWeeklyStreak: weekly.current,
    bestWeeklyStreak: weekly.best,
    last84DaysHeatmap,
  };
}
