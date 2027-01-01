"use server";

import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getLocalTodayDateStr } from "@/lib/date";
import { summarizeJumpEvolution } from "@/core/areia/jump-calculator";
import type {
  AreiaEuSnapshot,
  JumpEntryDto,
  MatchEntryDto,
  PrivatePainHistoryItem,
} from "./areia-types";
import {
  formatWeeklyLoadLabel,
} from "@/core/areia/sand-voice";
import {
  diffDaysBetweenLocalDates,
} from "@/core/areia/championship-planner";
import {
  PAIN_REGION_LABELS,
  parseAreiaCheckinNotes,
  parseAreiaGoalMetadata,
  parseAreiaMatchNotes,
  serializeAreiaGoalMetadata,
  serializeAreiaMatchNotes,
  type PainRegion,
  type SandSportCode,
} from "@/core/areia/types";

function readSurface(meta: Record<string, unknown> | null): "areia" | "quadra" {
  return meta?.surface === "quadra" ? "quadra" : "areia";
}

function readFlightTimeMs(meta: Record<string, unknown> | null): number | null {
  const raw = meta?.flightTimeMs;
  return typeof raw === "number" && Number.isFinite(raw) ? Math.round(raw) : null;
}

export async function getAreiaEuSnapshot(): Promise<AreiaEuSnapshot> {
  await connection();
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const sevenDaysAgoMs = Date.now() - 7 * 86_400_000;

  const [goalRows, streakRows, prefRows, jumpRows, sessionRows, checkinRows] =
    await Promise.all([
      db.select().from(schema.planningGoals)
        .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")))
        .orderBy(desc(schema.planningGoals.updatedAt)).limit(2),
      db.select({ currentWeeklyStreak: schema.streaks.currentWeeklyStreak }).from(schema.streaks)
        .where(eq(schema.streaks.userId, user.id)).limit(1),
      db.select({ channelPush: schema.notificationPreferences.channelPush }).from(schema.notificationPreferences)
        .where(and(eq(schema.notificationPreferences.userId, user.id), eq(schema.notificationPreferences.category, "dupla"))).limit(1),
      db.select().from(schema.athleteKpiMeasurements)
        .where(and(eq(schema.athleteKpiMeasurements.userId, user.id), eq(schema.athleteKpiMeasurements.kpiKey, "cmj_height_cm")))
        .orderBy(desc(schema.athleteKpiMeasurements.measuredAt)).limit(20),
      db.select().from(schema.workoutSessions)
        .where(and(eq(schema.workoutSessions.userId, user.id), eq(schema.workoutSessions.status, "completed")))
        .orderBy(desc(schema.workoutSessions.finishedAt)).limit(30),
      db.select({ notes: schema.bodyMetrics.notes }).from(schema.bodyMetrics)
        .where(and(eq(schema.bodyMetrics.userId, user.id), eq(schema.bodyMetrics.metricType, "areia_checkin")))
        .orderBy(desc(schema.bodyMetrics.recordedAt)).limit(14),
    ]);

  const activeGoal = goalRows.find((g) => parseAreiaGoalMetadata(g.notes) !== null) ?? goalRows[0] ?? null;
  const meta = parseAreiaGoalMetadata(activeGoal?.notes);
  const sandSport: SandSportCode = meta?.sandSport ?? "beach_volleyball";
  const targetDate = activeGoal?.targetDate ? String(activeGoal.targetDate).slice(0, 10) : null;

  const jumps: JumpEntryDto[] = jumpRows.map((row) => ({
    id: row.id,
    heightCm: Math.round(row.valueNumeric * 10) / 10,
    flightTimeMs: readFlightTimeMs(row.metadata),
    surface: readSurface(row.metadata),
    measuredAt: row.measuredAt.toISOString(),
  }));

  const jumpSummary = summarizeJumpEvolution(
    jumps.map((j) => ({ valueNumeric: j.heightCm, measuredAt: j.measuredAt }))
  );

  let weeklyLoadUa = 0;
  const matches: MatchEntryDto[] = [];
  for (const s of sessionRows) {
    const startMs = new Date(s.startedAt).getTime();
    const endMs = s.finishedAt ? new Date(s.finishedAt).getTime() : startMs + 45 * 60_000;
    const durMin = Math.max(5, Math.round((endMs - startMs) / 60_000));
    const rpe = typeof s.rpeSession === "number" ? s.rpeSession : 6;
    if (endMs >= sevenDaysAgoMs) {
      weeklyLoadUa += durMin * rpe;
    }

    if (s.sessionArchetypeCode === "sand_match") {
      const m = parseAreiaMatchNotes(s.notes);
      matches.push({
        id: s.id,
        dateStr: getLocalTodayDateStr(new Date(endMs)),
        partnerName: m?.partnerName ?? null,
        outcome: m?.outcome ?? "rachao",
        scoreText: m?.scoreText ?? null,
        durationMinutes: m?.durationMinutes ?? durMin,
        rpe,
      });
    }
  }

  const privatePainHistory: PrivatePainHistoryItem[] = [];
  for (const row of checkinRows) {
    const parsed = parseAreiaCheckinNotes(row.notes);
    if (!parsed) continue;
    const regions = (Object.keys(parsed.painMap) as PainRegion[])
      .filter((k) => parsed.painMap[k] > 0)
      .map((k) => PAIN_REGION_LABELS[k]);
    if (regions.length === 0) continue;
    const impactPt =
      parsed.painImpact === "stopped"
        ? "Parou o treino"
        : parsed.painImpact === "affected_training"
          ? "Afetou o treino"
          : "Incômodo leve";
    privatePainHistory.push({
      dateStr: parsed.localDate,
      regionsPt: regions,
      impactPt,
    });
  }

  return {
    userName: user.name,
    sandSport,
    weeklyStreak: streakRows[0]?.currentWeeklyStreak ?? 0,
    championshipTitle: activeGoal?.eventTitle ?? null,
    daysUntilChampionship: targetDate ? diffDaysBetweenLocalDates(todayStr, targetDate) : null,
    weeklyLoadLabel: formatWeeklyLoadLabel(weeklyLoadUa, 900),
    duplaNotificationsEnabled: prefRows[0]?.channelPush ?? true,
    jumps,
    jumpSummary,
    matches: matches.slice(0, 12),
    privatePainHistory: privatePainHistory.slice(0, 8),
  };
}

export async function recordAreiaJump(input: {
  heightCm: number;
  flightTimeMs?: number | null;
  surface?: "areia" | "quadra";
  sandSport?: SandSportCode;
}) {
  const user = await getOrCreateDemoUser();
  const value = Math.round(input.heightCm * 10) / 10;
  if (!Number.isFinite(value) || value < 10 || value > 130) {
    return { ok: false as const, error: "Informe um salto entre 10 e 130 cm." };
  }

  const [sportRow] = await db
    .select({ id: schema.sports.id })
    .from(schema.sports)
    .where(eq(schema.sports.code, "beach_volleyball"))
    .limit(1);

  await db.insert(schema.athleteKpiMeasurements).values({
    userId: user.id,
    sportId: sportRow?.id ?? null,
    modalityCode: "beach_volleyball",
    kpiKey: "cmj_height_cm",
    valueNumeric: value,
    unit: "cm",
    source: input.flightTimeMs ? "video_flight_time" : "manual_test",
    measuredAt: new Date(),
    metadata: {
      schema: "areia_jump_v1",
      sandSport: input.sandSport ?? "beach_volleyball",
      flightTimeMs: input.flightTimeMs ?? null,
      surface: input.surface ?? "areia",
    },
  });

  revalidatePath("/perfil");
  revalidatePath("/");
  return { ok: true as const, heightCm: value };
}

export async function logAreiaMatch20s(input: {
  sandSport: SandSportCode;
  partnerName?: string;
  outcome: "win" | "loss" | "rachao";
  scoreText?: string;
  durationMinutes: number;
  rpe: number;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const durationMinutes = Math.max(10, Math.min(240, Math.round(input.durationMinutes)));
  const rpe = Math.max(1, Math.min(10, Math.round(input.rpe)));
  const now = new Date();
  const startedAt = new Date(now.getTime() - durationMinutes * 60_000);

  const label =
    input.outcome === "win" ? "Vitória" : input.outcome === "loss" ? "Derrota" : "Jogo / rachão";
  const partnerClean = input.partnerName?.trim() || undefined;
  const scoreClean = input.scoreText?.trim() || undefined;

  const [session] = await db
    .insert(schema.workoutSessions)
    .values({
      userId: user.id,
      title: partnerClean ? `${label} · com ${partnerClean}` : label,
      modalityCode: "beach_volleyball",
      activityClass: "serious",
      sessionArchetypeCode: "sand_match",
      status: "completed",
      startedAt,
      finishedAt: now,
      rpeSession: rpe,
      notes: serializeAreiaMatchNotes({
        schema: "areia_match_v1",
        sandSport: input.sandSport,
        partnerName: partnerClean,
        outcome: input.outcome,
        scoreText: scoreClean,
        durationMinutes,
      }),
      clientSessionId: `match-${randomUUID()}`,
    })
    .returning();

  await db.insert(schema.activityEvents).values({
    userId: user.id,
    sessionId: session.id,
    source: "app_workout",
    localDate: todayStr,
    durationMinutes,
    activityClass: "serious",
    countsForStreak: true,
  });

  revalidatePath("/perfil");
  revalidatePath("/");
  revalidatePath("/turma");
  return { ok: true as const, sessionId: session.id };
}

export async function updateAreiaPreferences(input: {
  sandSport?: SandSportCode;
  duplaNotificationsEnabled?: boolean;
}) {
  const user = await getOrCreateDemoUser();

  if (typeof input.duplaNotificationsEnabled === "boolean") {
    const [existing] = await db
      .select({ id: schema.notificationPreferences.id })
      .from(schema.notificationPreferences)
      .where(
        and(
          eq(schema.notificationPreferences.userId, user.id),
          eq(schema.notificationPreferences.category, "dupla")
        )
      )
      .limit(1);

    if (existing) {
      await db
        .update(schema.notificationPreferences)
        .set({ channelPush: input.duplaNotificationsEnabled, updatedAt: new Date() })
        .where(eq(schema.notificationPreferences.id, existing.id));
    } else {
      await db.insert(schema.notificationPreferences).values({
        userId: user.id,
        category: "dupla",
        channelInApp: true,
        channelPush: input.duplaNotificationsEnabled,
        channelEmail: false,
      });
    }
  }

  if (input.sandSport) {
    const [activeGoal] = await db
      .select()
      .from(schema.planningGoals)
      .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")))
      .orderBy(desc(schema.planningGoals.updatedAt))
      .limit(1);
    if (activeGoal) {
      const prev = parseAreiaGoalMetadata(activeGoal.notes);
      await db
        .update(schema.planningGoals)
        .set({
          modalityLabel: input.sandSport === "footvolley" ? "Futevôlei" : "Vôlei de Praia",
          notes: serializeAreiaGoalMetadata({
            schema: "areia_v1",
            sandSport: input.sandSport,
            priority: prev?.priority ?? "principal",
            ctDays: prev?.ctDays ?? [2, 4],
            physicalDays: prev?.physicalDays ?? activeGoal.preferredWorkoutDays ?? [1, 3],
          }),
          updatedAt: new Date(),
        })
        .where(eq(schema.planningGoals.id, activeGoal.id));
    }
  }

  revalidatePath("/perfil");
  revalidatePath("/");
  revalidatePath("/plano");
  return { ok: true as const };
}
