"use server";

import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getPartnerDuplaSummaryForUser, joinByInviteCode } from "./areia-dupla";
import { getAnnualConsistencyForUser, syncUserStreakFromActivity } from "./areia-streak";
import { loadRoutineQuickOptions, syncRoutineTemplateDayOfWeek } from "./areia-routines-helper";
import { loadUserVitalitySnapshot } from "./areia-vitality-helper";
import { buildTodayDailyTasks } from "@/core/areia/daily-tasks";
import { getLocalJsDay, getLocalTodayDateStr } from "@/lib/date";
import {
  buildAreiaWeekSchedule,
  buildBackwardChampionshipRoadmap,
  buildTodaySandPrescription,
} from "@/core/areia/championship-planner";
import type { AreiaChampionshipDto, AreiaHomeAndPlanSnapshot } from "./areia-types";
import {
  parseAreiaCheckinNotes,
  parseAreiaGoalMetadata,
  serializeAreiaGoalMetadata,
  type AreiaGoalMetadata,
  type AthleteLevelCode,
  type ChampionshipPriority,
  type PlanFocusCode,
  type SandSportCode,
  type SessionDurationOption,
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

  const [profileRows, goalRows, checkinRows, sessionRows, dailyCheckinKeysRows, dupla, consistency, userRoutines] =
    await Promise.all([
      db.select({ onboardingCompletedAt: schema.profiles.onboardingCompletedAt }).from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1),
      db.select().from(schema.planningGoals).where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active"))).orderBy(desc(schema.planningGoals.updatedAt)).limit(3),
      db.select({ notes: schema.bodyMetrics.notes }).from(schema.bodyMetrics).where(and(eq(schema.bodyMetrics.userId, user.id), eq(schema.bodyMetrics.metricType, "areia_checkin"))).orderBy(desc(schema.bodyMetrics.recordedAt)).limit(5),
      db.select({ startedAt: schema.workoutSessions.startedAt, finishedAt: schema.workoutSessions.finishedAt }).from(schema.workoutSessions).where(and(eq(schema.workoutSessions.userId, user.id), eq(schema.workoutSessions.status, "completed"))).orderBy(desc(schema.workoutSessions.finishedAt)).limit(5),
      db.select({ commitmentKey: schema.planDailyCheckins.commitmentKey, completed: schema.planDailyCheckins.completed }).from(schema.planDailyCheckins).where(and(eq(schema.planDailyCheckins.userId, user.id), eq(schema.planDailyCheckins.localDate, todayStr))),
      getPartnerDuplaSummaryForUser(user.id),
      getAnnualConsistencyForUser(user.id, todayStr),
      loadRoutineQuickOptions(user.id),
    ]);

  const activeRow = goalRows.find((g) => parseAreiaGoalMetadata(g.notes) !== null) ?? goalRows[0] ?? null;
  const meta = parseAreiaGoalMetadata(activeRow?.notes);
  const sandSports: SandSportCode[] = meta?.sandSports && meta.sandSports.length > 0 ? meta.sandSports : [meta?.sandSport ?? "beach_volleyball"];
  const sandSport: SandSportCode = sandSports[0];
  const priority: ChampionshipPriority = meta?.priority ?? "principal";
  const ctDays = meta?.ctDays ?? [2, 4];
  const physicalDays = meta?.physicalDays ?? activeRow?.preferredWorkoutDays ?? [1, 3];
  const targetDate = activeRow?.targetDate ? String(activeRow.targetDate).slice(0, 10) : addDaysLocal(todayStr, 42);
  const athleteLevel: AthleteLevelCode = meta?.athleteLevel ?? "intermediario";
  const focus: PlanFocusCode = meta?.focus ?? "equilibrado";
  const sessionDurationMin: SessionDurationOption = meta?.sessionDurationMin ?? 30;
  const dayCustomLabels = meta?.dayCustomLabels ?? {};
  const validRoutineIds = new Set(userRoutines.map((r) => r.id));
  const effectiveDayRoutineMap: Record<string, string> = {};
  for (const r of userRoutines) {
    if (r.dayOfWeek !== null && r.dayOfWeek >= 0 && r.dayOfWeek <= 6) {
      effectiveDayRoutineMap[String(r.dayOfWeek)] = r.id;
    }
  }
  for (const [k, rid] of Object.entries(meta?.dayRoutineMap ?? {})) {
    if (validRoutineIds.has(rid)) effectiveDayRoutineMap[k] = rid;
  }
  const effectivePhysicalDays = Array.from(
    new Set([
      ...physicalDays,
      ...Object.keys(effectiveDayRoutineMap).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6),
    ])
  ).sort((a, b) => a - b);
  const routineTitleById = Object.fromEntries(userRoutines.map((r) => [r.id, r.title]));

  const championship: AreiaChampionshipDto | null = activeRow
    ? {
        id: activeRow.id,
        eventTitle: activeRow.eventTitle,
        targetDate,
        priority,
        sandSport,
        sandSports,
        ctDays,
        physicalDays: effectivePhysicalDays,
        athleteLevel,
        focus,
        sessionDurationMin,
        targetJumpCm: meta?.targetJumpCm ?? null,
        customNotes: meta?.customNotes ?? null,
        dayRoutineMap: effectiveDayRoutineMap,
        dayCustomLabels,
      }
    : null;

  const todayCheckin = checkinRows.map((r) => parseAreiaCheckinNotes(r.notes)).find((p) => p && p.localDate === todayStr) ?? null;
  const vitalityState = await loadUserVitalitySnapshot({
    userId: user.id,
    todayCheckin: todayCheckin
      ? { sleep: todayCheckin.sleep, energy: todayCheckin.energy, body: todayCheckin.body, focus: todayCheckin.focus }
      : null,
  });
  const roadmap = buildBackwardChampionshipRoadmap(todayStr, targetDate, priority);
  const weekSchedule = buildAreiaWeekSchedule({
    sandSport,
    phase: roadmap.currentPhase,
    ctDays,
    physicalDaysTarget: Math.max(1, Math.min(4, effectivePhysicalDays.length || 2)),
    explicitPhysicalDays: effectivePhysicalDays,
    focus,
    sessionDurationMin,
    dayRoutineMap: effectiveDayRoutineMap,
    dayCustomLabels,
    routineTitleById,
  });

  const todaySlot = weekSchedule.find((d) => d.jsDay === todayJsDay);
  const todayRoutine = todaySlot?.linkedRoutineId
    ? userRoutines.find((r) => r.id === todaySlot.linkedRoutineId) ?? null
    : null;
  const todayPrescription = buildTodaySandPrescription({
    sandSport,
    phase: roadmap.currentPhase,
    todayJsDay,
    ctDays,
    physicalDays: effectivePhysicalDays,
    athleteLevel,
    focus,
    sessionDurationMin,
    linkedRoutineTitle: todayRoutine?.title ?? null,
    linkedRoutineExercises: todayRoutine?.exercises ?? [],
    checkin: todayCheckin
      ? { sleep: todayCheckin.sleep, energy: todayCheckin.energy, body: todayCheckin.body, focus: todayCheckin.focus, painMap: todayCheckin.painMap, painImpact: todayCheckin.painImpact }
      : null,
  });

  const trainedToday = sessionRows.some((s) => getLocalTodayDateStr(new Date(s.finishedAt ?? s.startedAt)) === todayStr);
  const todayDailyTasks = buildTodayDailyTasks({
    todayTitle: todayPrescription.titlePt, durationMinutes: todayPrescription.durationMinutes,
    isCtDay: Boolean(todaySlot?.isCtDay), phaseLabelPt: roadmap.currentPhase.labelPt,
    phaseCode: roadmap.currentPhase.code, hasCheckinToday: Boolean(todayCheckin),
    trainedToday, adjustedByPain: todayPrescription.adjustedByPain,
  });

  return {
    userName: user.name,
    onboardingCompleted: Boolean(profileRows[0]?.onboardingCompletedAt || championship),
    todayStr, todayJsDay, sandSport, sandSports, championship, roadmap, weekSchedule,
    todayPrescription, todayDailyTasks,
    habitTrackerEnabled: vitalityState.habitTrackerEnabled,
    showDailyHabitsOnHome: vitalityState.showDailyHabitsOnHome,
    vitality: vitalityState.vitality,
    todayLinkedRoutineId: todayRoutine?.id ?? null,
    todayCompletedExerciseKeys: dailyCheckinKeysRows.filter((r) => r.completed).map((r) => r.commitmentKey),
    todayCheckin, trainedToday, dupla, consistency, userRoutines,
  };
}

export async function saveAreiaChampionship(input: {
  sandSport: SandSportCode;
  sandSports?: SandSportCode[];
  eventTitle: string;
  targetDate: string;
  priority: ChampionshipPriority;
  ctDays: number[];
  physicalDays: number[];
  athleteLevel?: AthleteLevelCode;
  focus?: PlanFocusCode;
  sessionDurationMin?: SessionDurationOption;
  targetJumpCm?: number | null;
  customNotes?: string | null;
  dayRoutineMap?: Record<string, string>;
  dayCustomLabels?: Record<string, string>;
  inviteCode?: string;
  markOnboardingComplete?: boolean;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const [prevGoal] = await db.select({ notes: schema.planningGoals.notes }).from(schema.planningGoals)
    .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")))
    .orderBy(desc(schema.planningGoals.updatedAt)).limit(1);
  const prevMeta = parseAreiaGoalMetadata(prevGoal?.notes);

  await db.update(schema.planningGoals).set({ status: "archived", updatedAt: new Date() })
    .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")));

  const sportsList = input.sandSports && input.sandSports.length > 0 ? Array.from(new Set(input.sandSports)) : [input.sandSport];
  const metaObj: AreiaGoalMetadata = {
    schema: "areia_v1",
    sandSport: sportsList[0],
    sandSports: sportsList,
    priority: input.priority,
    ctDays: input.ctDays,
    physicalDays: input.physicalDays,
    athleteLevel: input.athleteLevel ?? prevMeta?.athleteLevel ?? "intermediario",
    focus: input.focus ?? prevMeta?.focus ?? "equilibrado",
    sessionDurationMin: input.sessionDurationMin ?? prevMeta?.sessionDurationMin ?? 30,
    targetJumpCm: input.targetJumpCm !== undefined ? input.targetJumpCm : (prevMeta?.targetJumpCm ?? null),
    customNotes: input.customNotes !== undefined ? (input.customNotes?.trim() || undefined) : prevMeta?.customNotes,
    dayRoutineMap: input.dayRoutineMap ?? prevMeta?.dayRoutineMap,
    dayCustomLabels: input.dayCustomLabels ?? prevMeta?.dayCustomLabels,
  };

  const [created] = await db.insert(schema.planningGoals).values({
    userId: user.id,
    modalityCode: "beach_volleyball",
    mode: "competition",
    eventTitle: input.eventTitle.trim() || "Próximo campeonato",
    modalityLabel: sportsList.length === 2 ? "Futevôlei & Vôlei de Praia" : sportsList[0] === "footvolley" ? "Futevôlei" : "Vôlei de Praia",
    startDate: todayStr,
    targetDate: /^\d{4}-\d{2}-\d{2}$/.test(input.targetDate) ? input.targetDate : addDaysLocal(todayStr, 42),
    initialEa: 1600,
    targetEa: 1800,
    projectedPeakEa: 1800,
    targetDaysPerWeek: Math.max(1, Math.min(7, input.ctDays.length + input.physicalDays.length)),
    preferredWorkoutDays: input.physicalDays,
    status: "active",
    notes: serializeAreiaGoalMetadata(metaObj),
  }).returning();

  if (input.markOnboardingComplete) {
    const [existingProfile] = await db.select({ id: schema.profiles.id }).from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id)).limit(1);
    if (existingProfile) {
      await db.update(schema.profiles).set({ onboardingCompletedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.profiles.userId, user.id));
    } else {
      await db.insert(schema.profiles).values({ userId: user.id, onboardingCompletedAt: new Date() });
    }
  }

  const inviteResult = input.inviteCode?.trim() ? await joinByInviteCode(input.inviteCode.trim()) : null;
  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/perfil");
  return { ok: true as const, goalId: created.id, inviteResult };
}

export async function updateAreiaDayCustomization(input: {
  jsDay: number;
  slotKind: "ct" | "fisico" | "ct_fisico" | "descanso";
  routineId?: string | null;
  customLabel?: string | null;
}) {
  const user = await getOrCreateDemoUser();
  const [activeGoal] = await db.select().from(schema.planningGoals)
    .where(and(eq(schema.planningGoals.userId, user.id), eq(schema.planningGoals.status, "active")))
    .orderBy(desc(schema.planningGoals.updatedAt)).limit(1);
  const prev = parseAreiaGoalMetadata(activeGoal?.notes);
  const ctSet = new Set(prev?.ctDays ?? [2, 4]);
  const physSet = new Set(prev?.physicalDays ?? [1, 3]);
  const dayKey = String(input.jsDay);

  if (input.slotKind === "ct") { ctSet.add(input.jsDay); physSet.delete(input.jsDay); }
  else if (input.slotKind === "fisico") { physSet.add(input.jsDay); ctSet.delete(input.jsDay); }
  else if (input.slotKind === "ct_fisico") { ctSet.add(input.jsDay); physSet.add(input.jsDay); }
  else { ctSet.delete(input.jsDay); physSet.delete(input.jsDay); }

  const dayRoutineMap = { ...(prev?.dayRoutineMap ?? {}) };
  if (input.routineId) dayRoutineMap[dayKey] = input.routineId;
  else delete dayRoutineMap[dayKey];
  const dayCustomLabels = { ...(prev?.dayCustomLabels ?? {}) };
  if (input.customLabel?.trim()) dayCustomLabels[dayKey] = input.customLabel.trim().slice(0, 48);
  else delete dayCustomLabels[dayKey];

  const nextMeta = serializeAreiaGoalMetadata({
    schema: "areia_v1",
    sandSport: prev?.sandSport ?? "beach_volleyball",
    sandSports: prev?.sandSports,
    priority: prev?.priority ?? "principal",
    ctDays: Array.from(ctSet).sort((a, b) => a - b),
    physicalDays: Array.from(physSet).sort((a, b) => a - b),
    athleteLevel: prev?.athleteLevel ?? "intermediario",
    focus: prev?.focus ?? "equilibrado",
    sessionDurationMin: prev?.sessionDurationMin ?? 30,
    targetJumpCm: prev?.targetJumpCm ?? null,
    customNotes: prev?.customNotes,
    dayRoutineMap,
    dayCustomLabels,
  });

  if (activeGoal) {
    await db.update(schema.planningGoals).set({
      notes: nextMeta, preferredWorkoutDays: Array.from(physSet).sort((a, b) => a - b), updatedAt: new Date(),
    }).where(eq(schema.planningGoals.id, activeGoal.id));
  }
  await syncRoutineTemplateDayOfWeek({
    userId: user.id,
    jsDay: input.jsDay,
    routineId: input.routineId ?? null,
    previousRoutineId: prev?.dayRoutineMap?.[dayKey] ?? null,
  });
  revalidatePath("/plano");
  revalidatePath("/treinos");
  revalidatePath("/");
  return { ok: true as const };
}

export async function completeAreiaTodayWorkout(input: {
  title: string; durationMinutes: number; rpe: number; adjustedByPain?: boolean;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const now = new Date();
  const dur = Math.max(5, Math.min(180, Math.round(input.durationMinutes)));
  const [session] = await db.insert(schema.workoutSessions).values({
    userId: user.id, title: input.title.trim() || "Treino de areia", modalityCode: "beach_volleyball",
    activityClass: "complementary", sessionArchetypeCode: input.adjustedByPain ? "sand_adjusted" : "sand_physical",
    status: "completed", startedAt: new Date(now.getTime() - dur * 60_000), finishedAt: now,
    rpeSession: Math.max(1, Math.min(10, input.rpe)), clientSessionId: `areia-${randomUUID()}`,
  }).returning();
  await db.insert(schema.activityEvents).values({
    userId: user.id, sessionId: session.id, source: "app_workout", localDate: todayStr,
    durationMinutes: dur, activityClass: "complementary", countsForStreak: true,
  });
  await syncUserStreakFromActivity(user.id, todayStr);
  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/turma");
  revalidatePath("/perfil");
  return { ok: true as const, sessionId: session.id };
}
