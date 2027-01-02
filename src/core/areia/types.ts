export type SandSportCode = "footvolley" | "beach_volleyball";

export type ChampionshipPriority = "principal" | "preparatorio";

export type AthleteLevelCode =
  | "iniciante"
  | "intermediario"
  | "avancado"
  | "competitivo";

export type PlanFocusCode =
  | "salto_explosao"
  | "forca_prevencao"
  | "resistencia_torneio"
  | "equilibrado";

export type SessionDurationOption = 20 | 30 | 45 | 60;

export type ChampionshipPhaseCode =
  | "base"
  | "potencia"
  | "afinar"
  | "vespera"
  | "campeonato"
  | "pos_campeonato";

export type PainRegion =
  | "ombro"
  | "cotovelo_punho"
  | "pescoco_trapezio"
  | "lombar"
  | "core_abdomen"
  | "quadril_coxa"
  | "posterior_coxa"
  | "anterior_coxa"
  | "joelho"
  | "panturrilha"
  | "tornozelo_pe";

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

export type TurmaPostKind =
  | "activity_checkin"
  | "social_post"
  | CtPostKind
  | "group_chat";

export const ALL_PAIN_REGIONS: readonly PainRegion[] = [
  "ombro",
  "cotovelo_punho",
  "pescoco_trapezio",
  "lombar",
  "core_abdomen",
  "quadril_coxa",
  "posterior_coxa",
  "anterior_coxa",
  "joelho",
  "panturrilha",
  "tornozelo_pe",
] as const;

export const PAIN_REGION_GROUPS: readonly {
  id: "superiores" | "tronco" | "inferiores";
  labelPt: string;
  regions: readonly PainRegion[];
}[] = [
  { id: "superiores", labelPt: "Superiores", regions: ["ombro", "cotovelo_punho", "pescoco_trapezio"] },
  { id: "tronco", labelPt: "Tronco", regions: ["lombar", "core_abdomen"] },
  {
    id: "inferiores",
    labelPt: "Inferiores",
    regions: ["quadril_coxa", "posterior_coxa", "anterior_coxa", "joelho", "panturrilha", "tornozelo_pe"],
  },
] as const;

export const EMPTY_PAIN_MAP: AreiaPainMap = {
  ombro: 0,
  cotovelo_punho: 0,
  pescoco_trapezio: 0,
  lombar: 0,
  core_abdomen: 0,
  quadril_coxa: 0,
  posterior_coxa: 0,
  anterior_coxa: 0,
  joelho: 0,
  panturrilha: 0,
  tornozelo_pe: 0,
};

export const SAND_SPORT_LABELS: Record<SandSportCode, string> = {
  footvolley: "Futevôlei",
  beach_volleyball: "Vôlei de Praia",
};

export const ATHLETE_LEVEL_LABELS: Record<AthleteLevelCode, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
  competitivo: "Competitivo",
};

export const PLAN_FOCUS_LABELS: Record<PlanFocusCode, string> = {
  equilibrado: "Equilibrado",
  salto_explosao: "Salto e explosão",
  forca_prevencao: "Força e base",
  resistencia_torneio: "Resistência de torneio",
};

export const PAIN_REGION_LABELS: Record<PainRegion, string> = {
  ombro: "Ombro",
  cotovelo_punho: "Cotovelo / Punho",
  pescoco_trapezio: "Pescoço / Trapézio",
  lombar: "Lombar",
  core_abdomen: "Core / Abdômen",
  quadril_coxa: "Quadril / Adutor",
  posterior_coxa: "Posterior de coxa",
  anterior_coxa: "Anterior de coxa",
  joelho: "Joelho",
  panturrilha: "Panturrilha",
  tornozelo_pe: "Tornozelo / Pé",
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

export interface ProgressiveExerciseStep {
  id: string;
  namePt: string;
  prescriptionPt: string;
  cuePt: string;
  progressionPt: string;
}

export interface AreiaGoalMetadata {
  schema: "areia_v1";
  sandSport: SandSportCode;
  sandSports?: SandSportCode[];
  priority: ChampionshipPriority;
  ctDays: number[];
  physicalDays: number[];
  ctName?: string;
  athleteLevel?: AthleteLevelCode;
  focus?: PlanFocusCode;
  sessionDurationMin?: SessionDurationOption;
  targetJumpCm?: number | null;
  customNotes?: string;
  dayRoutineMap?: Record<string, string>;
  dayCustomLabels?: Record<string, string>;
}

export interface AreiaCheckinPayload {
  schema: "areia_checkin_v1";
  localDate: string;
  sleep: number;
  energy: number;
  body: number;
  focus: number;
  painMap: AreiaPainMap;
  painImpact: PainImpact;
  painNote?: string;
  adjustedWorkout: boolean;
}

export interface MatchParticipantRef {
  name: string;
  userId?: string;
  username?: string;
}

export interface AreiaMatchNotesPayload {
  schema: "areia_match_v1";
  mode?: "match" | "baba";
  sandSport: SandSportCode;
  partnerName?: string;
  partnerUserId?: string;
  partnerUsername?: string;
  opponents?: MatchParticipantRef[];
  outcome: "win" | "loss" | "rachao";
  scoreText?: string;
  gamesPlayedCount?: number;
  locationName?: string;
  durationMinutes: number;
}

export {
  serializeAreiaGoalMetadata,
  parseAreiaGoalMetadata,
  serializeAreiaCheckinNotes,
  parseAreiaCheckinNotes,
  serializeAreiaMatchNotes,
  parseAreiaMatchNotes,
} from "./serializers";
