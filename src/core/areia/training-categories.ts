export type TrainingCategoryCode =
  | "areia_quadra"
  | "cardio_endurance"
  | "forca_potencia"
  | "mobilidade_recuperacao"
  | "coletivos_lutas";

export type CourtIntensityCode = "tecnico" | "ritmo_jogo" | "torneio";
export type MuscleFocusCode = "inferior_salto" | "superior_ombro" | "corpo_todo" | "core_estabilidade";

export interface TrainingModalityOption {
  modalityCode: string;
  labelPt: string;
}

export interface TrainingCategoryDefinition {
  code: TrainingCategoryCode;
  labelPt: string;
  shortLabelPt: string;
  subtitlePt: string;
  defaultModalityCode: string;
  defaultDurationMin: number;
  modalities: readonly TrainingModalityOption[];
}

export const TRAINING_CATEGORIES: readonly TrainingCategoryDefinition[] = [
  {
    code: "areia_quadra",
    labelPt: "Areia & Quadra",
    shortLabelPt: "Areia",
    subtitlePt: "Sets, jogos e intensidade técnica",
    defaultModalityCode: "beach_volleyball",
    defaultDurationMin: 60,
    modalities: [
      { modalityCode: "beach_volleyball", labelPt: "Vôlei de Praia" },
      { modalityCode: "footvolley", labelPt: "Futevôlei" },
      { modalityCode: "beach_tennis", labelPt: "Beach Tennis" },
    ],
  },
  {
    code: "cardio_endurance",
    labelPt: "Cardio & Endurance",
    shortLabelPt: "Cardio",
    subtitlePt: "Distância, ritmo automático e altimetria",
    defaultModalityCode: "running",
    defaultDurationMin: 40,
    modalities: [
      { modalityCode: "running", labelPt: "Corrida" },
      { modalityCode: "cycling", labelPt: "Ciclismo" },
      { modalityCode: "swimming", labelPt: "Natação" },
      { modalityCode: "walking", labelPt: "Caminhada" },
    ],
  },
  {
    code: "forca_potencia",
    labelPt: "Força & Potência",
    shortLabelPt: "Força",
    subtitlePt: "Foco muscular e séries concluídas",
    defaultModalityCode: "strength",
    defaultDurationMin: 50,
    modalities: [
      { modalityCode: "strength", labelPt: "Musculação" },
      { modalityCode: "functional", labelPt: "Funcional" },
      { modalityCode: "calisthenics", labelPt: "Calistenia" },
    ],
  },
  {
    code: "mobilidade_recuperacao",
    labelPt: "Mobilidade & Recuperação",
    shortLabelPt: "Recuperar",
    subtitlePt: "Alongamento, yoga e alívio corporal",
    defaultModalityCode: "mobility",
    defaultDurationMin: 25,
    modalities: [
      { modalityCode: "mobility", labelPt: "Alongamento & Mobilidade" },
      { modalityCode: "yoga", labelPt: "Yoga" },
      { modalityCode: "physio_release", labelPt: "Liberação / Fisio" },
    ],
  },
  {
    code: "coletivos_lutas",
    labelPt: "Coletivos & Lutas",
    shortLabelPt: "Coletivo",
    subtitlePt: "Tempo em ação e intensidade competitiva",
    defaultModalityCode: "football",
    defaultDurationMin: 60,
    modalities: [
      { modalityCode: "football", labelPt: "Futebol" },
      { modalityCode: "futsal", labelPt: "Futsal" },
      { modalityCode: "martial_arts", labelPt: "Lutas" },
    ],
  },
] as const;

export const COURT_INTENSITY_LABELS: Record<CourtIntensityCode, string> = {
  tecnico: "Técnico",
  ritmo_jogo: "Ritmo de jogo",
  torneio: "Torneio / Forte",
};

export const MUSCLE_FOCUS_LABELS: Record<MuscleFocusCode, string> = {
  inferior_salto: "Pernas & salto",
  superior_ombro: "Superior & ombro",
  core_estabilidade: "Core & estabilidade",
  corpo_todo: "Corpo todo",
};

export function getTrainingCategory(code: TrainingCategoryCode): TrainingCategoryDefinition {
  return TRAINING_CATEGORIES.find((c) => c.code === code) ?? TRAINING_CATEGORIES[0];
}

export function getModalityLabelPt(modalityCode: string): string {
  for (const cat of TRAINING_CATEGORIES) {
    const found = cat.modalities.find((m) => m.modalityCode === modalityCode);
    if (found) return found.labelPt;
  }
  return "Treino";
}

function formatMinSec(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatCardioPaceOrSpeed(
  modalityCode: string,
  durationMinutes: number,
  distanceKm?: number | null
): string | null {
  if (!distanceKm || !Number.isFinite(distanceKm) || distanceKm <= 0) return null;
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return null;

  if (modalityCode === "cycling") {
    const kmh = distanceKm / (durationMinutes / 60);
    return `${kmh.toFixed(1)} km/h`;
  }
  if (modalityCode === "swimming") {
    const secsPer100m = (durationMinutes * 60) / (distanceKm * 10);
    return `${formatMinSec(secsPer100m)} /100m`;
  }
  const secsPerKm = (durationMinutes * 60) / distanceKm;
  return `${formatMinSec(secsPerKm)} /km`;
}

export interface TrainingSessionMetricsInput {
  categoryCode: TrainingCategoryCode;
  modalityCode: string;
  durationMinutes: number;
  rpe: number;
  loadUa: number;
  distanceKm?: number | null;
  elevationM?: number | null;
  setsOrMatches?: number | null;
  setsCount?: number | null;
  reliefFeel?: number | null;
  dispositionPre?: number | null;
  bodyRecoveryFeel?: number | null;
}

export function buildTrainingSessionMetrics(
  input: TrainingSessionMetricsInput
): { metricKey: string; metricValue: number; unit: string }[] {
  const metrics: { metricKey: string; metricValue: number; unit: string }[] = [
    { metricKey: "load_ua", metricValue: Math.max(0, Math.round(input.loadUa)), unit: "ua" },
  ];

  if (typeof input.distanceKm === "number" && Number.isFinite(input.distanceKm) && input.distanceKm > 0) {
    metrics.push({ metricKey: "distance_km", metricValue: Math.round(input.distanceKm * 100) / 100, unit: "km" });
  }
  if (typeof input.elevationM === "number" && Number.isFinite(input.elevationM) && input.elevationM > 0) {
    metrics.push({ metricKey: "elevation_m", metricValue: Math.round(input.elevationM), unit: "m" });
  }
  if (typeof input.setsOrMatches === "number" && Number.isFinite(input.setsOrMatches) && input.setsOrMatches > 0) {
    metrics.push({ metricKey: "matches_count", metricValue: Math.round(input.setsOrMatches), unit: "jogos" });
  }
  if (typeof input.setsCount === "number" && Number.isFinite(input.setsCount) && input.setsCount > 0) {
    metrics.push({ metricKey: "sets_count", metricValue: Math.round(input.setsCount), unit: "series" });
  }
  if (typeof input.reliefFeel === "number" && Number.isFinite(input.reliefFeel) && input.reliefFeel >= 1 && input.reliefFeel <= 5) {
    metrics.push({ metricKey: "relief_feel", metricValue: Math.round(input.reliefFeel), unit: "score_5" });
  }
  if (typeof input.dispositionPre === "number" && Number.isFinite(input.dispositionPre) && input.dispositionPre >= 1 && input.dispositionPre <= 5) {
    metrics.push({ metricKey: "disposition_pre", metricValue: Math.round(input.dispositionPre), unit: "score_5" });
  }
  if (typeof input.bodyRecoveryFeel === "number" && Number.isFinite(input.bodyRecoveryFeel) && input.bodyRecoveryFeel >= 1 && input.bodyRecoveryFeel <= 5) {
    metrics.push({ metricKey: "body_recovery_feel", metricValue: Math.round(input.bodyRecoveryFeel), unit: "score_5" });
  }

  return metrics;
}

export function buildPublicTrainingShareSummary(input: {
  categoryCode: TrainingCategoryCode;
  modalityCode: string;
  title: string;
  durationMinutes: number;
  rpe: number;
  distanceKm?: number | null;
  elevationM?: number | null;
  setsOrMatches?: number | null;
  courtIntensity?: CourtIntensityCode | null;
  muscleFocus?: MuscleFocusCode | null;
  setsCount?: number | null;
  dispositionPre?: number | null;
  bodyRecoveryFeel?: number | null;
  privateNotes?: string | null;
}): string {
  const safeTitle = input.title.trim() || getModalityLabelPt(input.modalityCode);
  const parts: string[] = [safeTitle, `${Math.max(1, Math.round(input.durationMinutes))} min`];

  if (input.categoryCode === "cardio_endurance" && input.distanceKm && input.distanceKm > 0) {
    const distLabel = Number.isInteger(input.distanceKm) ? `${input.distanceKm}` : input.distanceKm.toFixed(1);
    parts.push(`${distLabel} km`);
    const pace = formatCardioPaceOrSpeed(input.modalityCode, input.durationMinutes, input.distanceKm);
    if (pace) parts.push(pace);
    if (input.elevationM && input.elevationM > 0) parts.push(`+${Math.round(input.elevationM)} m`);
  } else if (input.categoryCode === "forca_potencia") {
    if (input.muscleFocus) parts.push(MUSCLE_FOCUS_LABELS[input.muscleFocus]);
    if (input.setsCount && input.setsCount > 0) parts.push(`${Math.round(input.setsCount)} séries`);
  } else if (input.categoryCode === "areia_quadra" || input.categoryCode === "coletivos_lutas") {
    if (input.setsOrMatches && input.setsOrMatches > 0) parts.push(`${Math.round(input.setsOrMatches)} jogos/sets`);
    if (input.courtIntensity) parts.push(COURT_INTENSITY_LABELS[input.courtIntensity]);
  }

  return parts.join(" · ");
}
