import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeHealthyHabitsSnapshot } from "../habits/healthy-habits-catalog";
import { computeSelyeVitalityIndex } from "./health-vitality";

describe("health-vitality — Índice de Vitalidade & Recuperação Selye", () => {
  it("retorna estado neutro estavel quando nao ha check-in, habitos ou disposicao", () => {
    const result = computeSelyeVitalityIndex({
      healthyHabits: null,
      todayCheckin: null,
      recentDispositionAvg: null,
    });

    assert.equal(result.score, 50);
    assert.equal(result.tier, "estavel");
    assert.equal(result.pillars.length, 5);
    assert.equal(result.checkinScore, null);
    assert.equal(result.habitsScore, null);
    assert.equal(result.recentDispositionScore, null);
  });

  it("calcula vitalidade alta quando habitos dos 5 pilares e check-in estao consistentes", () => {
    const today = "2027-01-02";
    const habits = computeHealthyHabitsSnapshot({
      todayDateStr: today,
      habits: [
        { id: "h1", axisCode: "hydration", presetCode: null, title: "Água", targetLabel: "3L", positiveImpactPt: null, eaImpact: 2, createdByRole: "athlete", isActive: true },
        { id: "h2", axisCode: "circadian_sleep", presetCode: null, title: "Sol", targetLabel: "15m", positiveImpactPt: null, eaImpact: 2, createdByRole: "athlete", isActive: true },
        { id: "h3", axisCode: "nutrition", presetCode: null, title: "Proteína", targetLabel: "3x", positiveImpactPt: null, eaImpact: 2, createdByRole: "athlete", isActive: true },
        { id: "h4", axisCode: "movement", presetCode: null, title: "Mobilidade", targetLabel: "10m", positiveImpactPt: null, eaImpact: 2, createdByRole: "athlete", isActive: true },
        { id: "h5", axisCode: "mind_recovery", presetCode: null, title: "Respiração", targetLabel: "5m", positiveImpactPt: null, eaImpact: 2, createdByRole: "athlete", isActive: true },
      ],
      logs: [
        { habitId: "h1", localDate: today, completed: true },
        { habitId: "h2", localDate: today, completed: true },
        { habitId: "h3", localDate: today, completed: true },
        { habitId: "h4", localDate: today, completed: true },
        { habitId: "h5", localDate: today, completed: true },
        { habitId: "h1", localDate: "2027-01-01", completed: true },
        { habitId: "h2", localDate: "2027-01-01", completed: true },
        { habitId: "h3", localDate: "2027-01-01", completed: true },
        { habitId: "h4", localDate: "2027-01-01", completed: true },
        { habitId: "h5", localDate: "2027-01-01", completed: true },
      ],
    });

    const result = computeSelyeVitalityIndex({
      healthyHabits: habits,
      todayCheckin: { sleep: 5, energy: 5, body: 4, focus: 5 },
      recentDispositionAvg: 4.8,
    });

    assert.ok(result.score >= 75, `Esperado >= 75, veio ${result.score}`);
    assert.equal(result.tier, "alta");
    assert.ok(result.habitsScore !== null && result.habitsScore > 0);
    assert.ok(result.checkinScore !== null && result.checkinScore >= 90);
    assert.equal(result.pillars.every((p) => p.activeCount === 1 && p.completedTodayCount === 1), true);
  });

  it("sinaliza atencao_recuperacao com linguagem calma quando sono e habitos estao baixos", () => {
    const emptyHabits = computeHealthyHabitsSnapshot({
      todayDateStr: "2027-01-02",
      habits: [
        { id: "h1", axisCode: "hydration", presetCode: null, title: "Água", targetLabel: null, positiveImpactPt: null, eaImpact: 2, createdByRole: "athlete", isActive: true },
      ],
      logs: [],
    });

    const result = computeSelyeVitalityIndex({
      healthyHabits: emptyHabits,
      todayCheckin: { sleep: 1, energy: 2, body: 2, focus: 2 },
      recentDispositionAvg: 2,
    });

    assert.ok(result.score < 48, `Esperado < 48, veio ${result.score}`);
    assert.equal(result.tier, "atencao_recuperacao");
    assert.doesNotMatch(result.summaryPt, /les[aã]o|diagn[oó]stico|doen[cç]a/i);
  });

  it("faz clamp estrito de valores fora de 1..5", () => {
    const result = computeSelyeVitalityIndex({
      healthyHabits: null,
      todayCheckin: { sleep: 99, energy: 99, body: 99, focus: 99 },
      recentDispositionAvg: -5,
    });

    assert.ok(result.score >= 0 && result.score <= 100);
    assert.equal(result.checkinScore, 100);
    assert.equal(result.recentDispositionScore, 0);
  });
});
