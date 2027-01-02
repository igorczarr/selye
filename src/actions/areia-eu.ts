"use server";

import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getAnnualConsistencyForUser, syncUserStreakFromActivity } from "./areia-streak";
import { getFriendsNetworkSnapshot } from "./areia-friends";
import { loadUserVitalitySnapshot } from "./areia-vitality-helper";
import { isWebPushConfigured, sendPushToUser } from "@/lib/web-push";
import { getLocalTodayDateStr } from "@/lib/date";
import { summarizeJumpEvolution } from "@/core/areia/jump-calculator";
import { formatWeeklyLoadLabel } from "@/core/areia/sand-voice";
import { diffDaysBetweenLocalDates } from "@/core/areia/championship-planner";
import type { AreiaEuSnapshot, JumpEntryDto, MatchEntryDto, PrivatePainHistoryItem } from "./areia-types";
import {
  ALL_PAIN_REGIONS,
  PAIN_REGION_LABELS,
  parseAreiaCheckinNotes,
  parseAreiaGoalMetadata,
  parseAreiaMatchNotes,
  serializeAreiaGoalMetadata,
  serializeAreiaMatchNotes,
  type MatchParticipantRef,
  type SandSportCode,
} from "@/core/areia/types";

export async function getAreiaEuSnapshot(): Promise<AreiaEuSnapshot> {
  await connection();
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const sevenDaysAgoMs = Date.now() - 7 * 86_400_000;

  const [goalRows, streakRows, prefRows, jumpRows, sessionRows, checkinRows, consistency, network] =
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
      getAnnualConsistencyForUser(user.id, todayStr),
      getFriendsNetworkSnapshot(),
    ]);

  const activeGoal = goalRows.find((g) => parseAreiaGoalMetadata(g.notes) !== null) ?? goalRows[0] ?? null;
  const meta = parseAreiaGoalMetadata(activeGoal?.notes);
  const sandSports: SandSportCode[] = meta?.sandSports && meta.sandSports.length > 0 ? meta.sandSports : [meta?.sandSport ?? "beach_volleyball"];
  const sandSport: SandSportCode = sandSports[0];
  const targetDate = activeGoal?.targetDate ? String(activeGoal.targetDate).slice(0, 10) : null;

  const jumps: JumpEntryDto[] = jumpRows.map((row) => ({
    id: row.id,
    heightCm: Math.round(row.valueNumeric * 10) / 10,
    flightTimeMs: typeof row.metadata?.flightTimeMs === "number" ? Math.round(row.metadata.flightTimeMs) : null,
    surface: row.metadata?.surface === "quadra" ? "quadra" : "areia",
    measuredAt: row.measuredAt.toISOString(),
  }));

  let weeklyLoadUa = 0;
  const matches: MatchEntryDto[] = [];
  for (const s of sessionRows) {
    const startMs = new Date(s.startedAt).getTime();
    const endMs = s.finishedAt ? new Date(s.finishedAt).getTime() : startMs + 45 * 60_000;
    const durMin = Math.max(5, Math.round((endMs - startMs) / 60_000));
    const rpe = typeof s.rpeSession === "number" ? s.rpeSession : 6;
    if (endMs >= sevenDaysAgoMs) weeklyLoadUa += durMin * rpe;

    if (s.sessionArchetypeCode === "sand_match" || s.sessionArchetypeCode === "sand_baba") {
      const m = parseAreiaMatchNotes(s.notes);
      matches.push({
        id: s.id,
        mode: s.sessionArchetypeCode === "sand_baba" || m?.mode === "baba" ? "baba" : "match",
        dateStr: getLocalTodayDateStr(new Date(endMs)),
        partnerName: m?.partnerName ?? null,
        partnerUsername: m?.partnerUsername ?? null,
        opponents: m?.opponents ?? [],
        outcome: m?.outcome ?? "rachao",
        scoreText: m?.scoreText ?? null,
        gamesPlayedCount: m?.gamesPlayedCount ?? null,
        locationName: m?.locationName ?? null,
        durationMinutes: m?.durationMinutes ?? durMin,
        rpe,
      });
    }
  }

  const privatePainHistory: PrivatePainHistoryItem[] = [];
  let todayCheckinForVitality: { sleep: number; energy: number; body: number; focus: number } | null = null;
  for (const row of checkinRows) {
    const parsed = parseAreiaCheckinNotes(row.notes);
    if (!parsed) continue;
    if (!todayCheckinForVitality && parsed.localDate === todayStr) {
      todayCheckinForVitality = { sleep: parsed.sleep, energy: parsed.energy, body: parsed.body, focus: parsed.focus };
    }
    const regions = ALL_PAIN_REGIONS.filter((k) => parsed.painMap[k] > 0).map((k) => PAIN_REGION_LABELS[k]);
    if (regions.length === 0) continue;
    privatePainHistory.push({
      dateStr: parsed.localDate,
      regionsPt: regions,
      impactPt: parsed.painImpact === "stopped" ? "Parou o treino" : parsed.painImpact === "affected_training" ? "Afetou o treino" : "Incômodo leve",
      note: parsed.painNote,
    });
  }
  const vitalityState = await loadUserVitalitySnapshot({ userId: user.id, todayCheckin: todayCheckinForVitality });

  return {
    userName: user.name,
    userUsername: user.username ?? null,
    bio: user.bio ?? null,
    sandSport,
    sandSports,
    habitTrackerEnabled: vitalityState.habitTrackerEnabled,
    vitality: vitalityState.vitality,
    weeklyStreak: Math.max(streakRows[0]?.currentWeeklyStreak ?? 0, consistency.currentWeeklyStreak),
    consistency,
    championshipTitle: activeGoal?.eventTitle ?? null,
    daysUntilChampionship: targetDate ? diffDaysBetweenLocalDates(todayStr, targetDate) : null,
    weeklyLoadLabel: formatWeeklyLoadLabel(weeklyLoadUa, 900),
    duplaNotificationsEnabled: prefRows[0]?.channelPush ?? true,
    jumps,
    jumpSummary: summarizeJumpEvolution(jumps.map((j) => ({ valueNumeric: j.heightCm, measuredAt: j.measuredAt }))),
    matches: matches.slice(0, 15),
    friends: network.friends,
    privatePainHistory: privatePainHistory.slice(0, 10),
  };
}

export async function recordAreiaJump(input: {
  heightCm: number; flightTimeMs?: number | null; surface?: "areia" | "quadra"; sandSport?: SandSportCode;
}) {
  const user = await getOrCreateDemoUser();
  const value = Math.round(input.heightCm * 10) / 10;
  if (!Number.isFinite(value) || value < 10 || value > 130) {
    return { ok: false as const, error: "Informe um salto entre 10 e 130 cm." };
  }
  const [sportRow] = await db.select({ id: schema.sports.id }).from(schema.sports)
    .where(eq(schema.sports.code, "beach_volleyball")).limit(1);
  await db.insert(schema.athleteKpiMeasurements).values({
    userId: user.id, sportId: sportRow?.id ?? null, modalityCode: "beach_volleyball",
    kpiKey: "cmj_height_cm", valueNumeric: value, unit: "cm",
    source: input.flightTimeMs ? "video_flight_time" : "manual_test", measuredAt: new Date(),
    metadata: { schema: "areia_jump_v1", sandSport: input.sandSport ?? "beach_volleyball", flightTimeMs: input.flightTimeMs ?? null, surface: input.surface ?? "areia" },
  });
  revalidatePath("/perfil");
  revalidatePath("/");
  return { ok: true as const, heightCm: value };
}

export async function logAreiaGameActivity(input: {
  mode: "match" | "baba";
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
  rpe: number;
  shareToFeed?: boolean;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const durationMinutes = Math.max(10, Math.min(300, Math.round(input.durationMinutes)));
  const rpe = Math.max(1, Math.min(10, Math.round(input.rpe)));
  const now = new Date();
  const isBaba = input.mode === "baba";
  const opps = (input.opponents ?? []).filter((o) => o.name.trim()).slice(0, 2);
  const title = isBaba
    ? input.locationName?.trim() || "Baba / rachão"
    : input.partnerName?.trim()
      ? `${input.outcome === "win" ? "Vitória" : "Derrota"} · com ${input.partnerName.trim()}`
      : input.outcome === "win" ? "Vitória na quadra" : "Jogo na quadra";

  const [session] = await db.insert(schema.workoutSessions).values({
    userId: user.id, title, modalityCode: "beach_volleyball", activityClass: "serious",
    sessionArchetypeCode: isBaba ? "sand_baba" : "sand_match", status: "completed",
    startedAt: new Date(now.getTime() - durationMinutes * 60_000), finishedAt: now, rpeSession: rpe,
    notes: serializeAreiaMatchNotes({
      schema: "areia_match_v1", mode: input.mode, sandSport: input.sandSport,
      partnerName: input.partnerName?.trim() || undefined,
      partnerUserId: input.partnerUserId || undefined,
      partnerUsername: input.partnerUsername || undefined,
      opponents: opps.length > 0 ? opps : undefined,
      outcome: isBaba ? "rachao" : input.outcome,
      scoreText: input.scoreText?.trim() || undefined,
      gamesPlayedCount: isBaba && input.gamesPlayedCount ? Math.max(1, Math.round(input.gamesPlayedCount)) : undefined,
      locationName: input.locationName?.trim() || undefined,
      durationMinutes,
    }),
    clientSessionId: `${isBaba ? "baba" : "match"}-${randomUUID()}`,
  }).returning();

  await db.insert(schema.activityEvents).values({
    userId: user.id, sessionId: session.id, source: "app_workout",
    localDate: todayStr, durationMinutes, activityClass: "serious", countsForStreak: true,
  });

  if (input.shareToFeed) {
    const oppNames = opps.map((o) => o.name).join(" e ");
    const postText = isBaba
      ? `${title}${input.gamesPlayedCount ? ` · ~${input.gamesPlayedCount} jogos` : ""} (${durationMinutes} min)`
      : `${title}${oppNames ? ` vs ${oppNames}` : ""}${input.scoreText ? ` · ${input.scoreText}` : ""}`;
    await db.insert(schema.posts).values({
      userId: user.id, sessionId: session.id, postType: "activity_checkin",
      contentText: postText, visibility: "followers",
    });
  }

  // Notifica amigos marcados na partida (apenas push + sino, zero e-mail)
  const taggedIds = new Set<string>();
  if (input.partnerUserId && input.partnerUserId !== user.id) taggedIds.add(input.partnerUserId);
  for (const o of opps) {
    if (o.userId && o.userId !== user.id) taggedIds.add(o.userId);
  }
  const actorFirst = user.name.trim().split(/\s+/)[0] || "Seu amigo";
  for (const uid of taggedIds) {
    await db.insert(schema.notifications).values({
      userId: uid, category: `partner_nudge:${user.id}`,
      title: `${actorFirst} marcou você num jogo`,
      body: `${title}${input.scoreText ? ` (${input.scoreText})` : ""}. Confere lá!`,
      actionUrl: "/perfil?aba=jogos", isRead: false,
    });
    if (isWebPushConfigured()) {
      await sendPushToUser(uid, { title: `${actorFirst} marcou você`, body: title, url: "/perfil?aba=jogos", tag: `selye-match-${session.id}` }, { bypassQuietHours: false })
        .catch((err: unknown) => (err instanceof Error ? err.message : "push_skipped"));
    }
  }

  await syncUserStreakFromActivity(user.id, todayStr);
  revalidatePath("/perfil");
  revalidatePath("/");
  revalidatePath("/turma");
  return { ok: true as const, sessionId: session.id };
}

export async function updateAreiaPreferences(input: {
  sandSport?: SandSportCode;
  sandSports?: SandSportCode[];
  duplaNotificationsEnabled?: boolean;
}) {
  const user = await getOrCreateDemoUser();
  if (typeof input.duplaNotificationsEnabled === "boolean") {
    const [existing] = await db.select({ id: schema.notificationPreferences.id }).from(schema.notificationPreferences)
      .where(and(eq(schema.notificationPreferences.userId, user.id), eq(schema.notificationPreferences.category, "dupla"))).limit(1);
    if (existing) {
      await db.update(schema.notificationPreferences).set({ channelPush: input.duplaNotificationsEnabled, channelEmail: false, updatedAt: new Date() })
        .where(eq(schema.notificationPreferences.id, existing.id));
    } else {
      await db.insert(schema.notificationPreferences).values({
        userId: user.id, category: "dupla", channelInApp: true, channelPush: input.duplaNotificationsEnabled, channelEmail: false,
      });
    }
  }

  const nextSports = input.sandSports && input.sandSports.length > 0
    ? Array.from(new Set(input.sandSports))
    : input.sandSport ? [input.sandSport] : null;
  if (nextSports) {
    const [activeGoal] = await db.select().from(schema.planningGoals)
      .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")))
      .orderBy(desc(schema.planningGoals.updatedAt)).limit(1);
    if (activeGoal) {
      const prev = parseAreiaGoalMetadata(activeGoal.notes);
      const label = nextSports.length === 2 ? "Futevôlei & Vôlei de Praia" : nextSports[0] === "footvolley" ? "Futevôlei" : "Vôlei de Praia";
      await db.update(schema.planningGoals).set({
        modalityLabel: label,
        notes: serializeAreiaGoalMetadata({
          ...(prev ?? { schema: "areia_v1", priority: "principal", ctDays: [2, 4], physicalDays: [1, 3] }),
          sandSport: nextSports[0], sandSports: nextSports,
        }),
        updatedAt: new Date(),
      }).where(eq(schema.planningGoals.id, activeGoal.id));
    }
  }
  revalidatePath("/perfil");
  revalidatePath("/ajustes");
  revalidatePath("/");
  revalidatePath("/plano");
  return { ok: true as const };
}
