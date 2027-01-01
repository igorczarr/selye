"use server";

import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getPartnerDuplaSummaryForUser, joinByInviteCode } from "./areia-dupla";
import { getLocalJsDay, getLocalTodayDateStr } from "@/lib/date";
import {
  buildAreiaWeekSchedule,
  buildBackwardChampionshipRoadmap,
  buildTodaySandPrescription,
} from "@/core/areia/championship-planner";
import type { AreiaChampionshipDto, AreiaHomeAndPlanSnapshot } from "./areia-types";
import {
  EMPTY_PAIN_MAP,
  parseAreiaCheckinNotes,
  parseAreiaGoalMetadata,
  serializeAreiaCheckinNotes,
  serializeAreiaGoalMetadata,
  type AreiaCheckinPayload,
  type AreiaPainMap,
  type ChampionshipPriority,
  type PainImpact,
  type SandSportCode,
} from "@/core/areia/types";

function addDaysLocal(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}

export async function getAreiaHomeAndPlanSnapshot(): Promise<AreiaHomeAndPlanSnapshot> {
  await connection();
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const todayJsDay = getLocalJsDay();

  const [profileRows, goalRows, checkinRows, sessionRows, dupla] = await Promise.all([
    db
      .select({ onboardingCompletedAt: schema.profiles.onboardingCompletedAt })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id))
      .limit(1),
    db
      .select()
      .from(schema.planningGoals)
      .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")))
      .orderBy(desc(schema.planningGoals.updatedAt))
      .limit(3),
    db
      .select({ notes: schema.bodyMetrics.notes, recordedAt: schema.bodyMetrics.recordedAt })
      .from(schema.bodyMetrics)
      .where(and(eq(schema.bodyMetrics.userId, user.id), eq(schema.bodyMetrics.metricType, "areia_checkin")))
      .orderBy(desc(schema.bodyMetrics.recordedAt))
      .limit(5),
    db
      .select({
        startedAt: schema.workoutSessions.startedAt,
        finishedAt: schema.workoutSessions.finishedAt,
      })
      .from(schema.workoutSessions)
      .where(and(eq(schema.workoutSessions.userId, user.id), eq(schema.workoutSessions.status, "completed")))
      .orderBy(desc(schema.workoutSessions.finishedAt))
      .limit(5),
    getPartnerDuplaSummaryForUser(user.id),
  ]);

  const activeRow =
    goalRows.find((g) => parseAreiaGoalMetadata(g.notes) !== null) ?? goalRows[0] ?? null;
  const meta = parseAreiaGoalMetadata(activeRow?.notes);

  const sandSport: SandSportCode = meta?.sandSport ?? "beach_volleyball";
  const priority: ChampionshipPriority = meta?.priority ?? "principal";
  const ctDays = meta?.ctDays ?? [2, 4];
  const physicalDays = meta?.physicalDays ?? activeRow?.preferredWorkoutDays ?? [1, 3];
  const targetDate = activeRow?.targetDate
    ? String(activeRow.targetDate).slice(0, 10)
    : addDaysLocal(todayStr, 42);

  const championship: AreiaChampionshipDto | null = activeRow
    ? {
        id: activeRow.id,
        eventTitle: activeRow.eventTitle,
        targetDate,
        priority,
        sandSport,
        ctDays,
        physicalDays,
      }
    : null;

  const todayCheckin =
    checkinRows
      .map((r) => parseAreiaCheckinNotes(r.notes))
      .find((p) => p && p.localDate === todayStr) ?? null;

  const roadmap = buildBackwardChampionshipRoadmap(todayStr, targetDate, priority);
  const weekSchedule = buildAreiaWeekSchedule({
    sandSport,
    phase: roadmap.currentPhase,
    ctDays,
    physicalDaysTarget: Math.max(1, Math.min(4, physicalDays.length || 2)),
    explicitPhysicalDays: physicalDays,
  });

  const todayPrescription = buildTodaySandPrescription({
    sandSport,
    phase: roadmap.currentPhase,
    todayJsDay,
    ctDays,
    physicalDays,
    checkin: todayCheckin
      ? {
          sleep: todayCheckin.sleep,
          body: todayCheckin.body,
          painMap: todayCheckin.painMap,
          painImpact: todayCheckin.painImpact,
        }
      : null,
  });

  const trainedToday = sessionRows.some((s) => {
    const dt = s.finishedAt
      ? getLocalTodayDateStr(new Date(s.finishedAt))
      : getLocalTodayDateStr(new Date(s.startedAt));
    return dt === todayStr;
  });

  return {
    userName: user.name,
    onboardingCompleted: Boolean(profileRows[0]?.onboardingCompletedAt || championship),
    todayStr,
    todayJsDay,
    sandSport,
    championship,
    roadmap,
    weekSchedule,
    todayPrescription,
    todayCheckin,
    trainedToday,
    dupla,
  };
}

export async function saveAreiaChampionship(input: {
  sandSport: SandSportCode;
  eventTitle: string;
  targetDate: string;
  priority: ChampionshipPriority;
  ctDays: number[];
  physicalDays: number[];
  inviteCode?: string;
  markOnboardingComplete?: boolean;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const cleanTitle = input.eventTitle.trim() || "Próximo campeonato";
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(input.targetDate)
    ? input.targetDate
    : addDaysLocal(todayStr, 42);

  await db
    .update(schema.planningGoals)
    .set({ status: "archived", updatedAt: new Date() })
    .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")));

  const meta = serializeAreiaGoalMetadata({
    schema: "areia_v1",
    sandSport: input.sandSport,
    priority: input.priority,
    ctDays: input.ctDays,
    physicalDays: input.physicalDays,
  });

  const [created] = await db
    .insert(schema.planningGoals)
    .values({
      userId: user.id,
      modalityCode: "beach_volleyball",
      mode: "competition",
      eventTitle: cleanTitle,
      modalityLabel: input.sandSport === "footvolley" ? "Futevôlei" : "Vôlei de Praia",
      startDate: todayStr,
      targetDate,
      initialEa: 1600,
      targetEa: 1800,
      projectedPeakEa: 1800,
      targetDaysPerWeek: Math.max(1, Math.min(7, input.ctDays.length + input.physicalDays.length)),
      preferredWorkoutDays: input.physicalDays,
      status: "active",
      notes: meta,
    })
    .returning();

  if (input.markOnboardingComplete) {
    const [existingProfile] = await db
      .select({ id: schema.profiles.id })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id))
      .limit(1);

    if (existingProfile) {
      await db
        .update(schema.profiles)
        .set({ onboardingCompletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.profiles.userId, user.id));
    } else {
      await db.insert(schema.profiles).values({
        userId: user.id,
        onboardingCompletedAt: new Date(),
      });
    }
  }

  let inviteResult: { ok: boolean; error?: string } | null = null;
  if (input.inviteCode?.trim()) {
    inviteResult = await joinByInviteCode(input.inviteCode.trim());
  }

  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/perfil");
  return { ok: true as const, goalId: created.id, inviteResult };
}

export async function submitAreiaCheckin(input: {
  sleep: 1 | 2 | 3;
  body: 1 | 2 | 3;
  painMap: AreiaPainMap;
  painImpact: PainImpact;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const safePain: AreiaPainMap = { ...EMPTY_PAIN_MAP, ...input.painMap };
  const hasPain =
    safePain.ombro > 0 ||
    safePain.lombar > 0 ||
    safePain.quadril_coxa > 0 ||
    safePain.joelho > 0;
  const adjustedWorkout = hasPain || input.painImpact === "affected_training" || input.painImpact === "stopped";
  const score = Math.round(((input.sleep + input.body) / 6) * 100 - (hasPain ? 18 : 0));

  const payload: AreiaCheckinPayload = {
    schema: "areia_checkin_v1",
    localDate: todayStr,
    sleep: input.sleep,
    body: input.body,
    painMap: safePain,
    painImpact: hasPain ? (input.painImpact === "none" ? "discomfort" : input.painImpact) : "none",
    adjustedWorkout,
  };

  const recent = await db
    .select({ id: schema.bodyMetrics.id, notes: schema.bodyMetrics.notes })
    .from(schema.bodyMetrics)
    .where(and(eq(schema.bodyMetrics.userId, user.id), eq(schema.bodyMetrics.metricType, "areia_checkin")))
    .orderBy(desc(schema.bodyMetrics.recordedAt))
    .limit(5);

  const existingToday = recent.find((r) => parseAreiaCheckinNotes(r.notes)?.localDate === todayStr);
  if (existingToday) {
    await db
      .update(schema.bodyMetrics)
      .set({
        valueNumeric: Math.max(20, Math.min(100, score)),
        notes: serializeAreiaCheckinNotes(payload),
        recordedAt: new Date(),
      })
      .where(eq(schema.bodyMetrics.id, existingToday.id));
  } else {
    await db.insert(schema.bodyMetrics).values({
      userId: user.id,
      metricType: "areia_checkin",
      valueNumeric: Math.max(20, Math.min(100, score)),
      unit: "pts",
      visibility: "private",
      source: "manual",
      notes: serializeAreiaCheckinNotes(payload),
    });
  }

  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/perfil");
  return { ok: true as const, checkin: payload };
}

export async function completeAreiaTodayWorkout(input: {
  title: string;
  durationMinutes: number;
  rpe: number;
  adjustedByPain?: boolean;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const now = new Date();
  const startedAt = new Date(now.getTime() - Math.max(5, Math.min(180, input.durationMinutes)) * 60_000);

  const [session] = await db
    .insert(schema.workoutSessions)
    .values({
      userId: user.id,
      title: input.title.trim() || "Treino de areia",
      modalityCode: "beach_volleyball",
      activityClass: "complementary",
      // Flag neutra para a dupla — nunca grava região de dor na sessão
      sessionArchetypeCode: input.adjustedByPain ? "sand_adjusted" : "sand_physical",
      status: "completed",
      startedAt,
      finishedAt: now,
      rpeSession: Math.max(1, Math.min(10, input.rpe)),
      clientSessionId: `areia-${randomUUID()}`,
    })
    .returning();

  await db.insert(schema.activityEvents).values({
    userId: user.id,
    sessionId: session.id,
    source: "app_workout",
    localDate: todayStr,
    durationMinutes: Math.max(5, Math.min(180, Math.round(input.durationMinutes))),
    activityClass: "complementary",
    countsForStreak: true,
  });

  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/turma");
  return { ok: true as const, sessionId: session.id };
}
