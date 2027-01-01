export type SandSportCode = "footvolley" | "beach_volleyball";

export type ChampionshipPriority = "principal" | "preparatorio";

export type ChampionshipPhaseCode =
  | "base"
  | "potencia"
  | "afinar"
  | "vespera"
  | "campeonato"
  | "pos_campeonato";

export type PainRegion = "ombro" | "lombar" | "quadril_coxa" | "joelho";

export type PainSeverity = 0 | 1 | 2;

export type PainImpact =
  | "none"
  | "discomfort"
  | "affected_training"
  | "stopped";

export type AreiaPainMap = Record<PainRegion, PainSeverity>;

export type PartnerDayStatus =
  | "treinou"
  | "ajustou"
  | "descansou"
  | "pendente";

export type CourtReactionCode = "bora" | "voou" | "tamo_junto";

export type CtPostKind = "ct_workout" | "ct_notice" | "ct_challenge";

export const EMPTY_PAIN_MAP: AreiaPainMap = {
  ombro: 0,
  lombar: 0,
  quadril_coxa: 0,
  joelho: 0,
};

export const SAND_SPORT_LABELS: Record<SandSportCode, string> = {
  footvolley: "Futevôlei",
  beach_volleyball: "Vôlei de Praia",
};

export const PAIN_REGION_LABELS: Record<PainRegion, string> = {
  ombro: "Ombro",
  lombar: "Lombar",
  quadril_coxa: "Quadril / Coxa",
  joelho: "Joelho",
};

export const COURT_REACTION_LABELS: Record<CourtReactionCode, string> = {
  bora: "Bora!",
  voou: "Voou",
  tamo_junto: "Tamo junto",
};

export const CT_POST_KIND_LABELS: Record<CtPostKind, string> = {
  ct_workout: "Treino",
  ct_notice: "Aviso",
  ct_challenge: "Desafio",
};

export interface AreiaGoalMetadata {
  schema: "areia_v1";
  sandSport: SandSportCode;
  priority: ChampionshipPriority;
  ctDays: number[]; // 0=Dom .. 6=Sáb
  physicalDays: number[]; // 0=Dom .. 6=Sáb
  ctName?: string;
}

export interface AreiaCheckinPayload {
  schema: "areia_checkin_v1";
  localDate: string; // YYYY-MM-DD
  sleep: 1 | 2 | 3; // 1=Ruim, 2=Ok, 3=Zerado
  body: 1 | 2 | 3; // 1=Travado, 2=Ok, 3=Solto
  painMap: AreiaPainMap;
  painImpact: PainImpact;
  adjustedWorkout: boolean;
}

export interface AreiaMatchNotesPayload {
  schema: "areia_match_v1";
  sandSport: SandSportCode;
  partnerName?: string;
  outcome: "win" | "loss" | "rachao";
  scoreText?: string;
  durationMinutes: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampJsDayList(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<number>();
  for (const item of raw) {
    if (typeof item === "number" && Number.isInteger(item) && item >= 0 && item <= 6) {
      valid.add(item);
    }
  }
  return Array.from(valid).sort((a, b) => a - b);
}

function toSeverity(value: unknown): PainSeverity {
  if (value === 2) return 2;
  if (value === 1) return 1;
  return 0;
}

export function serializeAreiaGoalMetadata(meta: AreiaGoalMetadata): string {
  return JSON.stringify(meta);
}

export function parseAreiaGoalMetadata(raw: string | null | undefined): AreiaGoalMetadata | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.schema !== "areia_v1") return null;
    const sandSport: SandSportCode =
      parsed.sandSport === "footvolley" ? "footvolley" : "beach_volleyball";
    const priority: ChampionshipPriority =
      parsed.priority === "preparatorio" ? "preparatorio" : "principal";
    return {
      schema: "areia_v1",
      sandSport,
      priority,
      ctDays: clampJsDayList(parsed.ctDays),
      physicalDays: clampJsDayList(parsed.physicalDays),
      ctName: typeof parsed.ctName === "string" ? parsed.ctName : undefined,
    };
  } catch {
    return null;
  }
}

export function serializeAreiaCheckinNotes(payload: AreiaCheckinPayload): string {
  return JSON.stringify(payload);
}

export function parseAreiaCheckinNotes(raw: string | null | undefined): AreiaCheckinPayload | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.schema !== "areia_checkin_v1") return null;
    const rawPain = isRecord(parsed.painMap) ? parsed.painMap : {};
    const sleep = parsed.sleep === 1 || parsed.sleep === 2 ? parsed.sleep : 3;
    const body = parsed.body === 1 || parsed.body === 2 ? parsed.body : 3;
    const painImpact: PainImpact =
      parsed.painImpact === "stopped" ||
      parsed.painImpact === "affected_training" ||
      parsed.painImpact === "discomfort"
        ? parsed.painImpact
        : "none";
    return {
      schema: "areia_checkin_v1",
      localDate: typeof parsed.localDate === "string" ? parsed.localDate : "",
      sleep,
      body,
      painMap: {
        ombro: toSeverity(rawPain.ombro),
        lombar: toSeverity(rawPain.lombar),
        quadril_coxa: toSeverity(rawPain.quadril_coxa),
        joelho: toSeverity(rawPain.joelho),
      },
      painImpact,
      adjustedWorkout: parsed.adjustedWorkout === true,
    };
  } catch {
    return null;
  }
}

export function serializeAreiaMatchNotes(payload: AreiaMatchNotesPayload): string {
  return JSON.stringify(payload);
}

export function parseAreiaMatchNotes(raw: string | null | undefined): AreiaMatchNotesPayload | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.schema !== "areia_match_v1") return null;
    const sandSport: SandSportCode =
      parsed.sandSport === "footvolley" ? "footvolley" : "beach_volleyball";
    const outcome: AreiaMatchNotesPayload["outcome"] =
      parsed.outcome === "win" || parsed.outcome === "loss" ? parsed.outcome : "rachao";
    return {
      schema: "areia_match_v1",
      sandSport,
      partnerName: typeof parsed.partnerName === "string" ? parsed.partnerName : undefined,
      outcome,
      scoreText: typeof parsed.scoreText === "string" ? parsed.scoreText : undefined,
      durationMinutes:
        typeof parsed.durationMinutes === "number" && Number.isFinite(parsed.durationMinutes)
          ? Math.max(5, Math.round(parsed.durationMinutes))
          : 45,
    };
  } catch {
    return null;
  }
}
