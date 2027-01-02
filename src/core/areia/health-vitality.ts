import type { HealthyHabitsSnapshot, HabitAxisCode } from "../habits/healthy-habits-catalog";

export type VitalityTier = "alta" | "estavel" | "atencao_recuperacao";

export type VitalityPillarCode =
  | "hydration"
  | "circadian_sleep"
  | "nutrition"
  | "movement"
  | "mind_recovery";

export interface VitalityPillarScore {
  code: VitalityPillarCode;
  labelPt: string;
  shortLabelPt: string;
  score: number;
  activeCount: number;
  completedTodayCount: number;
}

export interface SelyeVitalitySnapshot {
  score: number;
  tier: VitalityTier;
  headlinePt: string;
  summaryPt: string;
  checkinScore: number | null;
  habitsScore: number | null;
  recentDispositionScore: number | null;
  pillars: VitalityPillarScore[];
}

const CORE_PILLARS: readonly { code: VitalityPillarCode; labelPt: string; shortLabelPt: string }[] = [
  { code: "hydration", labelPt: "Hidratação", shortLabelPt: "Água" },
  { code: "circadian_sleep", labelPt: "Luz & Sono", shortLabelPt: "Sono" },
  { code: "nutrition", labelPt: "Nutrição", shortLabelPt: "Nutrição" },
  { code: "movement", labelPt: "Movimento", shortLabelPt: "Corpo" },
  { code: "mind_recovery", labelPt: "Mente & Foco", shortLabelPt: "Mente" },
] as const;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function scale1To5To100(value: number): number {
  const clamped = clamp(value, 1, 5);
  return Math.round(((clamped - 1) / 4) * 100);
}

function resolveTier(score: number): VitalityTier {
  if (score >= 75) return "alta";
  if (score >= 48) return "estavel";
  return "atencao_recuperacao";
}

function buildCopyForTier(
  tier: VitalityTier,
  hasAnySignal: boolean
): { headlinePt: string; summaryPt: string } {
  if (!hasAnySignal) {
    return {
      headlinePt: "Pronto para calibrar",
      summaryPt: "Faça seu check-in diário ou marque seus hábitos para acompanhar sua vitalidade.",
    };
  }
  if (tier === "alta") {
    return {
      headlinePt: "Vitalidade em alta",
      summaryPt: "Sono, disposição e hábitos estão em boa sintonia para treinar com consistência.",
    };
  }
  if (tier === "estavel") {
    return {
      headlinePt: "Ritmo equilibrado",
      summaryPt: "Boa base para manter o plano do dia. Pequenas pausas e hidratação sustentam a curva.",
    };
  }
  return {
    headlinePt: "Foco em recuperação",
    summaryPt: "Sinais sugerem pegar mais leve hoje: priorize sono, hidratação e soltura tranquila.",
  };
}

export function computeSelyeVitalityIndex(input: {
  healthyHabits: HealthyHabitsSnapshot | null;
  todayCheckin?: { sleep: number; energy: number; body: number; focus: number } | null;
  recentDispositionAvg?: number | null;
}): SelyeVitalitySnapshot {
  const habitsSnap = input.healthyHabits;
  const activeHabits = habitsSnap?.habits ?? [];

  const pillars: VitalityPillarScore[] = CORE_PILLARS.map((pillar) => {
    const matching = activeHabits.filter((h) => (h.axisCode as HabitAxisCode) === pillar.code);
    if (matching.length === 0) {
      return {
        code: pillar.code,
        labelPt: pillar.labelPt,
        shortLabelPt: pillar.shortLabelPt,
        score: 0,
        activeCount: 0,
        completedTodayCount: 0,
      };
    }

    const avg7d =
      matching.reduce((acc, h) => acc + clamp(h.adherence7dPercent, 0, 100), 0) / matching.length;
    const completedTodayCount = matching.filter((h) => h.completedToday).length;
    const todayPct = (completedTodayCount / matching.length) * 100;
    const score = Math.round(clamp(avg7d * 0.6 + todayPct * 0.4, 0, 100));

    return {
      code: pillar.code,
      labelPt: pillar.labelPt,
      shortLabelPt: pillar.shortLabelPt,
      score,
      activeCount: matching.length,
      completedTodayCount,
    };
  });

  const habitsScore =
    habitsSnap && habitsSnap.totalActiveCount > 0
      ? Math.round(
          clamp(
            habitsSnap.adherence7dPercent * 0.6 +
              habitsSnap.todayCompletionPercent * 0.4 +
              Math.min(6, Math.max(0, habitsSnap.eaBonusToday * 0.5)),
            0,
            100
          )
        )
      : null;

  const checkinScore = input.todayCheckin
    ? scale1To5To100(
        (clamp(input.todayCheckin.sleep, 1, 5) +
          clamp(input.todayCheckin.energy, 1, 5) +
          clamp(input.todayCheckin.body, 1, 5) +
          clamp(input.todayCheckin.focus, 1, 5)) /
          4
      )
    : null;

  const recentDispositionScore =
    typeof input.recentDispositionAvg === "number" && Number.isFinite(input.recentDispositionAvg)
      ? scale1To5To100(input.recentDispositionAvg)
      : null;

  const weightedParts: { value: number; weight: number }[] = [];
  if (habitsScore !== null) weightedParts.push({ value: habitsScore, weight: 0.5 });
  if (checkinScore !== null) weightedParts.push({ value: checkinScore, weight: 0.35 });
  if (recentDispositionScore !== null) weightedParts.push({ value: recentDispositionScore, weight: 0.15 });

  const hasAnySignal = weightedParts.length > 0;
  const totalWeight = weightedParts.reduce((sum, p) => sum + p.weight, 0);
  const rawScore = hasAnySignal
    ? weightedParts.reduce((sum, p) => sum + p.value * p.weight, 0) / totalWeight
    : 50;
  const score = Math.round(clamp(rawScore, 0, 100));
  const tier = resolveTier(score);
  const { headlinePt, summaryPt } = buildCopyForTier(tier, hasAnySignal);

  return {
    score,
    tier,
    headlinePt,
    summaryPt,
    checkinScore,
    habitsScore,
    recentDispositionScore,
    pillars,
  };
}
