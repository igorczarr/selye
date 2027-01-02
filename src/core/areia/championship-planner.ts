import type {
  ChampionshipPhaseCode,
  ChampionshipPriority,
  PlanFocusCode,
  SandSportCode,
  SessionDurationOption,
} from "./types";
import { COACH_REVIEW_DISCLAIMER } from "./daily-prescription";

export {
  COACH_REVIEW_DISCLAIMER,
  buildTodaySandPrescription,
  type TodayCheckinInput,
  type TodaySandPrescription,
} from "./daily-prescription";

export interface ChampionshipPhaseInfo {
  code: ChampionshipPhaseCode;
  labelPt: string;
  windowLabelPt: string;
  focusPt: string;
  volumeReductionPercent: number;
  summaryPt: string;
}

export interface ChampionshipRoadmap {
  daysUntil: number;
  startedShortNotice: boolean;
  shortNoticeMessagePt: string | null;
  currentPhase: ChampionshipPhaseInfo;
  phases: ChampionshipPhaseInfo[];
  coachReviewDisclaimer: string;
}

export interface AreiaWeekDayPlan {
  jsDay: number; // 0=Dom .. 6=Sáb
  shortLabelPt: string;
  isCtDay: boolean;
  isPhysicalDay: boolean;
  slotLabelPt: string;
  durationMinutes: number;
  kind: "ct" | "fisico" | "ativacao" | "descanso";
  linkedRoutineId: string | null;
  linkedRoutineTitle: string | null;
  customLabel: string | null;
}

const WEEK_ORDER_MONDAY_FIRST = [
  { jsDay: 1, label: "Seg" },
  { jsDay: 2, label: "Ter" },
  { jsDay: 3, label: "Qua" },
  { jsDay: 4, label: "Qui" },
  { jsDay: 5, label: "Sex" },
  { jsDay: 6, label: "Sáb" },
  { jsDay: 0, label: "Dom" },
] as const;

export function diffDaysBetweenLocalDates(fromDateStr: string, toDateStr: string): number {
  const from = new Date(`${fromDateStr.slice(0, 10)}T12:00:00Z`).getTime();
  const to = new Date(`${toDateStr.slice(0, 10)}T12:00:00Z`).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.round((to - from) / 86_400_000);
}

export function resolveChampionshipPhase(
  daysUntilChampionship: number,
  priority: ChampionshipPriority
): ChampionshipPhaseInfo {
  if (daysUntilChampionship < 0) {
    return {
      code: "pos_campeonato",
      labelPt: "Pós-campeonato",
      windowLabelPt: "Depois da quadra",
      focusPt: "Recuperar o corpo e marcar o próximo",
      volumeReductionPercent: 40,
      summaryPt: "Solte o corpo e escolha a próxima data quando estiver pronto.",
    };
  }
  if (daysUntilChampionship === 0) {
    return {
      code: "campeonato",
      labelPt: "Dia de campeonato",
      windowLabelPt: "Hoje",
      focusPt: "Aquecimento leve e foco na quadra",
      volumeReductionPercent: 80,
      summaryPt: "Nada de inventar carga hoje. Ative rápido e vá voar na quadra.",
    };
  }
  if (daysUntilChampionship <= 2) {
    return {
      code: "vespera",
      labelPt: "Véspera",
      windowLabelPt: "1 a 2 dias antes",
      focusPt: "Ativação leve e descanso",
      volumeReductionPercent: 65,
      summaryPt: "Corpo fresco ganha jogo. Só ativação curta e bom sono.",
    };
  }
  if (daysUntilChampionship <= 14) {
    const isMajor = priority === "principal";
    const volumeReductionPercent = isMajor ? 45 : daysUntilChampionship <= 7 ? 30 : 15;
    return {
      code: "afinar",
      labelPt: "Hora de afinar",
      windowLabelPt: "7 a 14 dias antes",
      focusPt: "Menos volume, mantendo a intensidade",
      volumeReductionPercent,
      summaryPt: isMajor
        ? "Corte no volume para chegar inteiro e rápido no campeonato principal."
        : "Campeonato preparatório: ajusta o volume sem frear demais a semana.",
    };
  }
  if (daysUntilChampionship <= 55) {
    return {
      code: "potencia",
      labelPt: "Potência",
      windowLabelPt: "3 a 7 semanas antes",
      focusPt: "Pliometria e velocidade",
      volumeReductionPercent: 10,
      summaryPt: "Menos repetição lenta, mais explosão e salto para transferir pro jogo.",
    };
  }
  return {
    code: "base",
    labelPt: "Base",
    windowLabelPt: "8 semanas ou mais",
    focusPt: "Força e tolerância a salto",
    volumeReductionPercent: 0,
    summaryPt: "Constrói força, ombro firme e perna preparada para segurar a temporada.",
  };
}

export function buildBackwardChampionshipRoadmap(
  todayStr: string,
  targetDateStr: string,
  priority: ChampionshipPriority
): ChampionshipRoadmap {
  const daysUntil = diffDaysBetweenLocalDates(todayStr, targetDateStr);
  const currentPhase = resolveChampionshipPhase(daysUntil, priority);

  const orderedCodes: ChampionshipPhaseCode[] = ["base", "potencia", "afinar", "vespera"];
  const representativeDays: Record<ChampionshipPhaseCode, number> = {
    base: 60,
    potencia: 30,
    afinar: 10,
    vespera: 2,
    campeonato: 0,
    pos_campeonato: -1,
  };

  let phases: ChampionshipPhaseInfo[] = [];
  if (daysUntil >= 1) {
    const startIdx = orderedCodes.indexOf(currentPhase.code);
    const sliceFrom = startIdx >= 0 ? startIdx : orderedCodes.length - 1;
    phases = orderedCodes
      .slice(sliceFrom)
      .map((code) => resolveChampionshipPhase(representativeDays[code], priority));
  } else {
    phases = [currentPhase];
  }

  const startedShortNotice = daysUntil >= 1 && daysUntil < 56;
  const shortNoticeMessagePt = startedShortNotice
    ? `Começamos direto em ${currentPhase.labelPt} para respeitar seu prazo, sem tentar compensar o que ficou para trás.`
    : null;

  return {
    daysUntil,
    startedShortNotice,
    shortNoticeMessagePt,
    currentPhase,
    phases,
    coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
  };
}

function pickPhysicalDays(ctDays: number[], physicalDaysTarget: number): number[] {
  const clampedTarget = Math.max(1, Math.min(4, Math.round(physicalDaysTarget)));
  const ctSet = new Set(ctDays);
  const candidates = WEEK_ORDER_MONDAY_FIRST.map((d) => d.jsDay).filter((d) => !ctSet.has(d));
  const pool =
    candidates.length >= clampedTarget ? candidates : WEEK_ORDER_MONDAY_FIRST.map((d) => d.jsDay);

  const chosen: number[] = [];
  const step = Math.max(1, Math.floor(pool.length / clampedTarget));
  for (let i = 0; i < pool.length && chosen.length < clampedTarget; i += step) {
    chosen.push(pool[i]);
  }
  for (const d of pool) {
    if (chosen.length >= clampedTarget) break;
    if (!chosen.includes(d)) chosen.push(d);
  }
  return chosen;
}

export function buildAreiaWeekSchedule(input: {
  sandSport: SandSportCode;
  phase: ChampionshipPhaseInfo;
  ctDays: number[];
  physicalDaysTarget: number;
  explicitPhysicalDays?: number[];
  focus?: PlanFocusCode;
  sessionDurationMin?: SessionDurationOption;
  dayRoutineMap?: Record<string, string>;
  dayCustomLabels?: Record<string, string>;
  routineTitleById?: Record<string, string>;
}): AreiaWeekDayPlan[] {
  const ctSet = new Set(input.ctDays);
  const physicalList =
    input.explicitPhysicalDays && input.explicitPhysicalDays.length > 0
      ? input.explicitPhysicalDays
      : pickPhysicalDays(input.ctDays, input.physicalDaysTarget);
  const physSet = new Set(physicalList);

  const defaultPhysLabel =
    input.focus === "salto_explosao"
      ? "Salto e explosão"
      : input.focus === "forca_prevencao"
        ? "Força e base"
        : input.focus === "resistencia_torneio"
          ? "Resistência"
          : input.phase.code === "base"
            ? "Força e salto"
            : input.phase.code === "potencia"
              ? "Potência"
              : input.phase.code === "afinar"
                ? "Afinar rápido"
                : "Ativação leve";

  const baseDuration =
    input.sessionDurationMin ??
    (input.phase.code === "vespera" || input.phase.code === "campeonato"
      ? 15
      : input.phase.code === "afinar"
        ? 20
        : input.sandSport === "beach_volleyball"
          ? 35
          : 30);

  return WEEK_ORDER_MONDAY_FIRST.map(({ jsDay, label }) => {
    const key = String(jsDay);
    const isCtDay = ctSet.has(jsDay);
    const nextDayIsCt = ctSet.has((jsDay + 1) % 7);
    const isPhysicalDay = physSet.has(jsDay);
    const linkedRoutineId = input.dayRoutineMap?.[key] ?? null;
    const linkedRoutineTitle = linkedRoutineId ? input.routineTitleById?.[linkedRoutineId] ?? null : null;
    const customLabel = input.dayCustomLabels?.[key]?.trim() || null;

    if (isPhysicalDay) {
      const compactBeforeCt = nextDayIsCt && !isCtDay && !customLabel && !linkedRoutineTitle && !input.sessionDurationMin;
      const slotLabelPt = customLabel ?? linkedRoutineTitle ?? (compactBeforeCt ? "Ombro e core" : defaultPhysLabel);
      return {
        jsDay,
        shortLabelPt: label,
        isCtDay,
        isPhysicalDay: true,
        slotLabelPt,
        durationMinutes: compactBeforeCt ? 20 : baseDuration,
        kind: input.phase.code === "vespera" ? "ativacao" : "fisico",
        linkedRoutineId,
        linkedRoutineTitle,
        customLabel,
      };
    }

    if (isCtDay) {
      return {
        jsDay,
        shortLabelPt: label,
        isCtDay: true,
        isPhysicalDay: false,
        slotLabelPt: customLabel ?? "Quadra / CT",
        durationMinutes: 60,
        kind: "ct",
        linkedRoutineId,
        linkedRoutineTitle,
        customLabel,
      };
    }

    return {
      jsDay,
      shortLabelPt: label,
      isCtDay: false,
      isPhysicalDay: false,
      slotLabelPt: customLabel ?? "Recuperar",
      durationMinutes: 0,
      kind: "descanso",
      linkedRoutineId,
      linkedRoutineTitle,
      customLabel,
    };
  });
}
