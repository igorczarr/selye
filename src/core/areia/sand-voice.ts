import type { PartnerDayStatus } from "./types";

export function formatReadinessHeadline(readinessScore: number): string {
  const score = Number.isFinite(readinessScore) ? readinessScore : 65;
  if (score < 55) return "Hoje pega leve";
  if (score < 76) return "Ritmo bom hoje";
  return "Bora voar hoje";
}

export function formatWeeklyLoadLabel(
  weeklyLoadUa: number,
  weeklyBaselineUa: number = 500
): "Semana tranquila" | "Semana na medida" | "Semana puxada" {
  const baseline = Math.max(200, Number.isFinite(weeklyBaselineUa) ? weeklyBaselineUa : 500);
  const ratio = Math.max(0, weeklyLoadUa) / baseline;
  if (ratio < 0.7) return "Semana tranquila";
  if (ratio <= 1.2) return "Semana na medida";
  return "Semana puxada";
}

export function formatStreakResumeMessage(missedDays: number): string {
  void missedDays;
  return "Bora retomar? Seu plano já se ajustou";
}

export function getPartnerStatusLabelPt(status: PartnerDayStatus): string {
  switch (status) {
    case "treinou":
      return "Treinou hoje";
    case "ajustou":
      return "Ajustou o treino";
    case "descansou":
      return "Descansou hoje";
    case "pendente":
    default:
      return "Falta treinar";
  }
}

export interface RawPartnerInput {
  partnerUserId: string;
  partnerName: string;
  status: PartnerDayStatus;
  championshipTargetDate: string | null;
  daysUntilChampionship: number | null;
  // Campos sensíveis que podem existir na origem e são descartados aqui:
  painMap?: unknown;
  painImpact?: unknown;
  notes?: unknown;
}

export interface SanitizedPartnerSnapshot {
  partnerUserId: string;
  partnerFirstName: string;
  status: PartnerDayStatus;
  statusLabelPt: string;
  championshipTargetDate: string | null;
  daysUntilChampionship: number | null;
}

/**
 * Fronteira estrita de privacidade da dupla:
 * garante por tipo e runtime que nenhum dado de dor ou nota privada atravesse para o parceiro.
 */
export function sanitizePartnerSnapshotForDupla(
  raw: RawPartnerInput
): SanitizedPartnerSnapshot {
  const firstName = raw.partnerName.trim().split(/\s+/)[0] || "Parceiro";
  return {
    partnerUserId: raw.partnerUserId,
    partnerFirstName: firstName,
    status: raw.status,
    statusLabelPt: getPartnerStatusLabelPt(raw.status),
    championshipTargetDate: raw.championshipTargetDate,
    daysUntilChampionship: raw.daysUntilChampionship,
  };
}
