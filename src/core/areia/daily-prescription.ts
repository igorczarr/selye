import {
  PAIN_REGION_LABELS,
  type AreiaPainMap,
  type PainImpact,
  type PainRegion,
  type SandSportCode,
} from "./types";
import type { ChampionshipPhaseInfo } from "./championship-planner";

export const COACH_REVIEW_DISCLAIMER =
  "Os prazos e treinos são um ponto de partida para o seu preparador físico revisar.";

export interface TodayCheckinInput {
  sleep: 1 | 2 | 3;
  body: 1 | 2 | 3;
  painMap: AreiaPainMap;
  painImpact: PainImpact;
}

export interface TodaySandPrescription {
  kind: "fisico" | "ct_leve" | "ativacao" | "descanso";
  headlinePt: string;
  titlePt: string;
  subtitlePt: string;
  durationMinutes: number;
  blocks: string[];
  adjustedByPain: boolean;
  adjustmentReasonPt: string | null;
  professionalCareNotePt: string | null;
  coachReviewDisclaimer: string;
}

function findPrimaryPainRegion(
  painMap: AreiaPainMap
): { region: PainRegion; severity: 1 | 2 } | null {
  const regions: PainRegion[] = ["joelho", "lombar", "quadril_coxa", "ombro"];
  let top: { region: PainRegion; severity: 1 | 2 } | null = null;
  for (const region of regions) {
    const sev = painMap[region];
    if (sev === 2) return { region, severity: 2 };
    if (sev === 1 && !top) top = { region, severity: 1 };
  }
  return top;
}

function painBlocksForRegion(region: PainRegion): string[] {
  if (region === "ombro") {
    return [
      "Sem carga acima da cabeça hoje",
      "Manguito e controle escapular leve (3x12)",
      "Core anti-rotação e força de perna controlada (15 min)",
    ];
  }
  if (region === "lombar") {
    return [
      "Sem carga axial nem saltos repetidos",
      "Core estável (prancha e dead bug) (3x30s)",
      "Mobilidade de quadril e ativação de glúteo (10 min)",
    ];
  }
  return [
    "Sem pliometria nem saltos hoje",
    "Isometria protetora de coxa/joelho (4x30s)",
    "Estabilidade de ombro e core (12 min)",
  ];
}

export function buildTodaySandPrescription(input: {
  sandSport: SandSportCode;
  phase: ChampionshipPhaseInfo;
  todayJsDay: number;
  ctDays: number[];
  physicalDays: number[];
  checkin: TodayCheckinInput | null;
}): TodaySandPrescription {
  const primaryPain = input.checkin ? findPrimaryPainRegion(input.checkin.painMap) : null;
  const stoppedOrSevere =
    input.checkin?.painImpact === "stopped" || primaryPain?.severity === 2;

  if (stoppedOrSevere) {
    const regionLabel = primaryPain ? PAIN_REGION_LABELS[primaryPain.region].toLowerCase() : "corpo";
    return {
      kind: "descanso",
      headlinePt: "Hoje pega leve",
      titlePt: "Mobilidade leve e descanso",
      subtitlePt: `Seu plano aliviou a carga por incômodo em ${regionLabel}.`,
      durationMinutes: 15,
      blocks: [
        "Respiração calma e soltura de quadril (5 min)",
        "Mobilidade leve sem dor (10 min)",
        "Sem saltos nem carga hoje",
      ],
      adjustedByPain: true,
      adjustmentReasonPt: `Ajustado por dor em ${regionLabel}.`,
      professionalCareNotePt:
        "Dor que trava o treino pede avaliação de fisioterapeuta ou médico.",
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (input.phase.code === "campeonato") {
    return {
      kind: "ativacao",
      headlinePt: "Dia de campeonato. Bora voar",
      titlePt: "Aquecimento rápido pré-quadra",
      subtitlePt: "Solte tornozelo, quadril e ombro antes do primeiro saque.",
      durationMinutes: 12,
      blocks: [
        "Mobilidade de quadril e tornozelo (4 min)",
        "Elástico de ombro (4 min)",
        "2 saltos leves de ativação",
      ],
      adjustedByPain: false,
      adjustmentReasonPt: null,
      professionalCareNotePt: null,
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (input.phase.code === "vespera") {
    return {
      kind: "ativacao",
      headlinePt: "Véspera: corpo fresco ganha jogo",
      titlePt: "Ativação leve e descanso",
      subtitlePt: "Nada pesado hoje. Chegue inteiro e rápido amanhã.",
      durationMinutes: 15,
      blocks: [
        "Mobilidade dinâmica (5 min)",
        "Ativação de glúteo e core (5 min)",
        "Ombro leve com elástico (5 min)",
      ],
      adjustedByPain: false,
      adjustmentReasonPt: null,
      professionalCareNotePt: null,
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (primaryPain) {
    const regionLabel = PAIN_REGION_LABELS[primaryPain.region].toLowerCase();
    return {
      kind: "fisico",
      headlinePt: "Hoje pega leve",
      titlePt: `Treino ajustado · protege ${regionLabel}`,
      subtitlePt: "Mantemos o ritmo sem sobrecarregar a região sensível.",
      durationMinutes: 20,
      blocks: painBlocksForRegion(primaryPain.region),
      adjustedByPain: true,
      adjustmentReasonPt: `Ajustado por incômodo leve em ${regionLabel}.`,
      professionalCareNotePt:
        "Se o incômodo persistir por mais de alguns dias, procure um fisioterapeuta.",
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  const nextDayIsCt = input.ctDays.includes((input.todayJsDay + 1) % 7);
  const lowEnergy = input.checkin && (input.checkin.sleep === 1 || input.checkin.body === 1);
  const headlinePt = lowEnergy
    ? "Hoje pega leve"
    : input.checkin?.sleep === 3 && input.checkin?.body === 3
      ? "Bora voar hoje"
      : "Ritmo bom hoje";

  if (nextDayIsCt) {
    return {
      kind: "fisico",
      headlinePt,
      titlePt:
        input.sandSport === "footvolley"
          ? "20 min de quadril e core antes da quadra"
          : "20 min de ombro e core antes da quadra",
      subtitlePt: "CT amanhã. Sessão curta para entrar solto e inteiro.",
      durationMinutes: 20,
      blocks:
        input.sandSport === "footvolley"
          ? ["Mobilidade de quadril (5 min)", "Core estável (8 min)", "Panturrilha e tornozelo (7 min)"]
          : ["Manguito e escápula (8 min)", "Core anti-extensão (6 min)", "Torácica e quadril (6 min)"],
      adjustedByPain: false,
      adjustmentReasonPt: null,
      professionalCareNotePt: null,
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (input.phase.code === "afinar") {
    return {
      kind: "fisico",
      headlinePt,
      titlePt: "Hora de afinar · 20 min rápido",
      subtitlePt: "Menos volume, mantendo a velocidade e a firmeza.",
      durationMinutes: 20,
      blocks: [
        "2x3 saltos verticais com pausa longa",
        "2x5 força rápida de perna",
        "Core e ombro leve (6 min)",
      ],
      adjustedByPain: false,
      adjustmentReasonPt: null,
      professionalCareNotePt: null,
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (input.phase.code === "potencia") {
    return {
      kind: "fisico",
      headlinePt,
      titlePt: "Potência e velocidade na medida",
      subtitlePt: "Foco em pular mais alto com recuperação entre séries.",
      durationMinutes: 30,
      blocks: [
        "3x4 saltos com pausa completa",
        "3x5 agachamento ou avanço firme",
        "Ombro e core (8 min)",
      ],
      adjustedByPain: false,
      adjustmentReasonPt: null,
      professionalCareNotePt: null,
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  return {
    kind: "fisico",
    headlinePt,
    titlePt: "Base de força e salto",
    subtitlePt: "Sustenta seu corpo para aguentar jogos e torneios inteiros.",
    durationMinutes: 35,
    blocks: [
      "3x8 agachamento ou passada",
      "3x8 posterior de coxa",
      "Ombro, panturrilha e core (12 min)",
    ],
    adjustedByPain: false,
    adjustmentReasonPt: null,
    professionalCareNotePt: null,
    coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
  };
}
