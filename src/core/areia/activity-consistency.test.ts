import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildAnnualConsistencySummary } from "./activity-consistency";

describe("Annual Consistency & Active Days in Year — Selye", () => {
  it("conta dias ativos no ano, streaks diaria/semanal e heatmap de 84 dias", () => {
    const dates = [
      "2026-12-30",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-05",
      "2027-01-06",
      "2027-01-07",
    ];
    const summary = buildAnnualConsistencySummary(dates, 3, "2027-01-07");

    assert.equal(summary.year, 2027);
    assert.equal(summary.activeDaysInYear, 6);
    assert.equal(summary.totalDaysInYear, 365);
    assert.equal(summary.dayOfYear, 7);
    assert.equal(summary.currentDailyStreak, 3);
    assert.equal(summary.bestDailyStreak, 3);
    assert.equal(summary.last84DaysHeatmap.length, 84);
    assert.equal(summary.last84DaysHeatmap[83]?.dateStr, "2027-01-07");
    assert.equal(summary.last84DaysHeatmap[83]?.active, true);
    assert.equal(summary.last84DaysHeatmap[83]?.isToday, true);
  });

  it("lida graciosamente com historico vazio", () => {
    const summary = buildAnnualConsistencySummary([], 3, "2027-01-01");
    assert.equal(summary.activeDaysInYear, 0);
    assert.equal(summary.currentDailyStreak, 0);
    assert.equal(summary.bestDailyStreak, 0);
    assert.equal(summary.currentWeeklyStreak, 0);
    assert.equal(summary.last84DaysHeatmap.length, 84);
  });
});
