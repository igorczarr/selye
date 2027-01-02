import {
  ALL_PAIN_REGIONS,
  EMPTY_PAIN_MAP,
  type AreiaCheckinPayload,
  type AreiaGoalMetadata,
  type AreiaMatchNotesPayload,
  type AreiaPainMap,
  type AthleteLevelCode,
  type ChampionshipPriority,
  type PainImpact,
  type PainSeverity,
  type PlanFocusCode,
  type SandSportCode,
  type SessionDurationOption,
} from "./types";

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

function toScale1to5(value: unknown, isLegacy3Scale: boolean): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 3;
  if (isLegacy3Scale) {
    if (value <= 1) return 2;
    if (value === 2) return 3;
    return 5;
  }
  return Math.max(1, Math.min(5, Math.round(value)));
}

function readStringMap(raw: unknown): Record<string, string> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (/^[0-6]$/.test(k) && typeof v === "string" && v.trim()) {
      out[k] = v.trim();
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function serializeAreiaGoalMetadata(meta: AreiaGoalMetadata): string {
  return JSON.stringify(meta);
}

export function parseAreiaGoalMetadata(raw: string | null | undefined): AreiaGoalMetadata | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.schema !== "areia_v1") return null;
    const sandSports = Array.isArray(parsed.sandSports)
      ? parsed.sandSports.filter((s): s is SandSportCode => s === "footvolley" || s === "beach_volleyball")
      : undefined;
    const sandSport: SandSportCode =
      sandSports?.[0] ?? (parsed.sandSport === "footvolley" ? "footvolley" : "beach_volleyball");
    const priority: ChampionshipPriority =
      parsed.priority === "preparatorio" ? "preparatorio" : "principal";
    const lvl = parsed.athleteLevel;
    const athleteLevel: AthleteLevelCode | undefined =
      lvl === "iniciante" || lvl === "intermediario" || lvl === "avancado" || lvl === "competitivo"
        ? lvl
        : undefined;
    const fc = parsed.focus;
    const focus: PlanFocusCode | undefined =
      fc === "salto_explosao" || fc === "forca_prevencao" || fc === "resistencia_torneio" || fc === "equilibrado"
        ? fc
        : undefined;
    const dur = parsed.sessionDurationMin;
    const sessionDurationMin: SessionDurationOption | undefined =
      dur === 20 || dur === 30 || dur === 45 || dur === 60 ? dur : undefined;
    const targetJumpCm =
      typeof parsed.targetJumpCm === "number" && Number.isFinite(parsed.targetJumpCm) && parsed.targetJumpCm > 0
        ? Math.round(parsed.targetJumpCm * 10) / 10
        : null;
    return {
      schema: "areia_v1",
      sandSport,
      sandSports: sandSports && sandSports.length > 0 ? Array.from(new Set(sandSports)) : [sandSport],
      priority,
      ctDays: clampJsDayList(parsed.ctDays),
      physicalDays: clampJsDayList(parsed.physicalDays),
      ctName: typeof parsed.ctName === "string" ? parsed.ctName : undefined,
      athleteLevel,
      focus,
      sessionDurationMin,
      targetJumpCm,
      customNotes: typeof parsed.customNotes === "string" ? parsed.customNotes : undefined,
      dayRoutineMap: readStringMap(parsed.dayRoutineMap),
      dayCustomLabels: readStringMap(parsed.dayCustomLabels),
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
    const isLegacy3Scale = parsed.energy === undefined && parsed.focus === undefined;
    const sleep = toScale1to5(parsed.sleep, isLegacy3Scale);
    const body = toScale1to5(parsed.body, isLegacy3Scale);
    const energy = isLegacy3Scale ? Math.round((sleep + body) / 2) : toScale1to5(parsed.energy, false);
    const focus = isLegacy3Scale ? 4 : toScale1to5(parsed.focus, false);
    const painImpact: PainImpact =
      parsed.painImpact === "stopped" ||
      parsed.painImpact === "affected_training" ||
      parsed.painImpact === "discomfort"
        ? parsed.painImpact
        : "none";
    const painMap: AreiaPainMap = { ...EMPTY_PAIN_MAP };
    for (const region of ALL_PAIN_REGIONS) {
      painMap[region] = toSeverity(rawPain[region]);
    }
    return {
      schema: "areia_checkin_v1",
      localDate: typeof parsed.localDate === "string" ? parsed.localDate : "",
      sleep,
      energy,
      body,
      focus,
      painMap,
      painImpact,
      painNote: typeof parsed.painNote === "string" && parsed.painNote.trim() ? parsed.painNote.trim() : undefined,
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
    const mode: "match" | "baba" =
      parsed.mode === "baba" || outcome === "rachao" ? "baba" : "match";
    const opponents = Array.isArray(parsed.opponents)
      ? parsed.opponents
          .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.name === "string" && item.name.trim().length > 0)
          .slice(0, 2)
          .map((item) => ({
            name: String(item.name).trim(),
            userId: typeof item.userId === "string" ? item.userId : undefined,
            username: typeof item.username === "string" ? item.username : undefined,
          }))
      : undefined;
    return {
      schema: "areia_match_v1",
      mode,
      sandSport,
      partnerName: typeof parsed.partnerName === "string" ? parsed.partnerName : undefined,
      partnerUserId: typeof parsed.partnerUserId === "string" ? parsed.partnerUserId : undefined,
      partnerUsername: typeof parsed.partnerUsername === "string" ? parsed.partnerUsername : undefined,
      opponents: opponents && opponents.length > 0 ? opponents : undefined,
      outcome,
      scoreText: typeof parsed.scoreText === "string" ? parsed.scoreText : undefined,
      gamesPlayedCount:
        typeof parsed.gamesPlayedCount === "number" && Number.isFinite(parsed.gamesPlayedCount)
          ? Math.max(1, Math.round(parsed.gamesPlayedCount))
          : undefined,
      locationName: typeof parsed.locationName === "string" ? parsed.locationName : undefined,
      durationMinutes:
        typeof parsed.durationMinutes === "number" && Number.isFinite(parsed.durationMinutes)
          ? Math.max(5, Math.round(parsed.durationMinutes))
          : 45,
    };
  } catch {
    return null;
  }
}
