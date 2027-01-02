"use server";

import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getLocalTodayDateStr } from "@/lib/date";
import { getUserHealthyHabitsSnapshot } from "./habits";
import { loadUserVitalitySnapshot } from "./areia-vitality-helper";
import type { SelyeVitalitySnapshot } from "@/core/areia/health-vitality";
import type { PrivatePainHistoryItem } from "./areia-types";
import type { HealthyHabitsSnapshot } from "@/core/habits/healthy-habits-catalog";
import {
  ALL_PAIN_REGIONS,
  PAIN_REGION_LABELS,
  parseAreiaCheckinNotes,
  parseAreiaGoalMetadata,
  serializeAreiaGoalMetadata,
  type SandSportCode,
} from "@/core/areia/types";

export interface AccountSettingsSnapshot {
  sandSports: SandSportCode[];
  duplaNotificationsEnabled: boolean;
  championshipRemindersEnabled: boolean;
  ctNoticesEnabled: boolean;
  habitTrackerEnabled: boolean;
  showDailyHabitsOnHome: boolean;
  vitality: SelyeVitalitySnapshot;
  isProfilePrivate: boolean;
  weeklyGoalDays: number;
  physicalHistory: PrivatePainHistoryItem[];
  healthyHabits: HealthyHabitsSnapshot;
}

export async function getShowDailyHabitsOnHome(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ channelInApp: schema.notificationPreferences.channelInApp })
    .from(schema.notificationPreferences)
    .where(
      and(
        eq(schema.notificationPreferences.userId, userId),
        eq(schema.notificationPreferences.category, "home_habits")
      )
    )
    .limit(1);
  return row?.channelInApp ?? false;
}

export async function getAccountSettingsSnapshot(): Promise<AccountSettingsSnapshot> {
  await connection();
  const user = await getOrCreateDemoUser();

  const [goalRows, prefRows, profileRows, weeklyGoalRows, checkinRows, healthyHabits] =
    await Promise.all([
      db
        .select({ notes: schema.planningGoals.notes })
        .from(schema.planningGoals)
        .where(
          and(
            eq(schema.planningGoals.userId, user.id),
            eq(schema.planningGoals.status, "active")
          )
        )
        .orderBy(desc(schema.planningGoals.updatedAt))
        .limit(2),
      db
        .select({
          category: schema.notificationPreferences.category,
          channelPush: schema.notificationPreferences.channelPush,
          channelInApp: schema.notificationPreferences.channelInApp,
        })
        .from(schema.notificationPreferences)
        .where(eq(schema.notificationPreferences.userId, user.id)),
      db
        .select({ isPrivate: schema.profiles.isPrivate })
        .from(schema.profiles)
        .where(eq(schema.profiles.userId, user.id))
        .limit(1),
      db
        .select({ targetDaysPerWeek: schema.weeklyGoals.targetDaysPerWeek })
        .from(schema.weeklyGoals)
        .where(eq(schema.weeklyGoals.userId, user.id))
        .orderBy(desc(schema.weeklyGoals.createdAt))
        .limit(1),
      db
        .select({ notes: schema.bodyMetrics.notes })
        .from(schema.bodyMetrics)
        .where(
          and(
            eq(schema.bodyMetrics.userId, user.id),
            eq(schema.bodyMetrics.metricType, "areia_checkin")
          )
        )
        .orderBy(desc(schema.bodyMetrics.recordedAt))
        .limit(14),
      getUserHealthyHabitsSnapshot(),
    ]);

  const meta = parseAreiaGoalMetadata(goalRows[0]?.notes);
  const sandSports: SandSportCode[] =
    meta?.sandSports && meta.sandSports.length > 0
      ? meta.sandSports
      : [meta?.sandSport ?? "beach_volleyball"];

  const prefMap = new Map(prefRows.map((p) => [p.category, p.channelPush]));
  const latestParsedCheckin = checkinRows.map((r) => parseAreiaCheckinNotes(r.notes)).find((p) => p !== null) ?? null;
  const todayStr = getLocalTodayDateStr();
  const todayCheckinForVitality = latestParsedCheckin && latestParsedCheckin.localDate === todayStr
    ? { sleep: latestParsedCheckin.sleep, energy: latestParsedCheckin.energy, body: latestParsedCheckin.body, focus: latestParsedCheckin.focus }
    : null;
  const vitalityState = await loadUserVitalitySnapshot({
    userId: user.id,
    todayCheckin: todayCheckinForVitality,
    healthyHabits,
  });

  const physicalHistory: PrivatePainHistoryItem[] = [];
  for (const row of checkinRows) {
    const parsed = parseAreiaCheckinNotes(row.notes);
    if (!parsed) continue;
    const regions = ALL_PAIN_REGIONS.filter((k) => parsed.painMap[k] > 0).map(
      (k) => PAIN_REGION_LABELS[k]
    );
    if (regions.length === 0) continue;
    physicalHistory.push({
      dateStr: parsed.localDate,
      regionsPt: regions,
      impactPt:
        parsed.painImpact === "stopped"
          ? "Parou o treino"
          : parsed.painImpact === "affected_training"
            ? "Afetou o treino"
            : "Incômodo leve",
      note: parsed.painNote,
    });
  }

  return {
    sandSports,
    duplaNotificationsEnabled: prefMap.get("dupla") ?? true,
    championshipRemindersEnabled: prefMap.get("training") ?? true,
    ctNoticesEnabled: prefMap.get("team") ?? true,
    habitTrackerEnabled: vitalityState.habitTrackerEnabled,
    showDailyHabitsOnHome: vitalityState.showDailyHabitsOnHome,
    vitality: vitalityState.vitality,
    isProfilePrivate: profileRows[0]?.isPrivate ?? false,
    weeklyGoalDays: weeklyGoalRows[0]?.targetDaysPerWeek ?? 3,
    physicalHistory: physicalHistory.slice(0, 10),
    healthyHabits,
  };
}

async function upsertNotificationPref(
  userId: string,
  category: "dupla" | "training" | "team" | "home_habits" | "habit_tracker",
  opts: { push?: boolean; inApp?: boolean }
) {
  const [existing] = await db
    .select({ id: schema.notificationPreferences.id })
    .from(schema.notificationPreferences)
    .where(
      and(
        eq(schema.notificationPreferences.userId, userId),
        eq(schema.notificationPreferences.category, category)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .update(schema.notificationPreferences)
      .set({
        ...(typeof opts.push === "boolean" ? { channelPush: opts.push } : {}),
        ...(typeof opts.inApp === "boolean" ? { channelInApp: opts.inApp } : {}),
        channelEmail: false,
        updatedAt: new Date(),
      })
      .where(eq(schema.notificationPreferences.id, existing.id));
  } else {
    await db.insert(schema.notificationPreferences).values({
      userId,
      category,
      channelInApp: opts.inApp ?? true,
      channelPush: opts.push ?? false,
      channelEmail: false,
    });
  }
}

export async function updateAccountSettingsAction(input: {
  sandSports?: SandSportCode[];
  duplaNotificationsEnabled?: boolean;
  championshipRemindersEnabled?: boolean;
  ctNoticesEnabled?: boolean;
  habitTrackerEnabled?: boolean;
  showDailyHabitsOnHome?: boolean;
  isProfilePrivate?: boolean;
  weeklyGoalDays?: number;
}) {
  const user = await getOrCreateDemoUser();

  if (typeof input.duplaNotificationsEnabled === "boolean") {
    await upsertNotificationPref(user.id, "dupla", { push: input.duplaNotificationsEnabled });
  }
  if (typeof input.championshipRemindersEnabled === "boolean") {
    await upsertNotificationPref(user.id, "training", { push: input.championshipRemindersEnabled });
  }
  if (typeof input.ctNoticesEnabled === "boolean") {
    await upsertNotificationPref(user.id, "team", { push: input.ctNoticesEnabled });
  }
  if (typeof input.habitTrackerEnabled === "boolean") {
    await upsertNotificationPref(user.id, "habit_tracker", { inApp: input.habitTrackerEnabled, push: false });
  }
  if (typeof input.showDailyHabitsOnHome === "boolean") {
    await upsertNotificationPref(user.id, "home_habits", { inApp: input.showDailyHabitsOnHome, push: false });
  }

  if (typeof input.isProfilePrivate === "boolean") {
    const [existingProfile] = await db
      .select({ id: schema.profiles.id })
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, user.id))
      .limit(1);
    if (existingProfile) {
      await db
        .update(schema.profiles)
        .set({ isPrivate: input.isProfilePrivate, updatedAt: new Date() })
        .where(eq(schema.profiles.id, existingProfile.id));
    } else {
      await db.insert(schema.profiles).values({
        userId: user.id,
        isPrivate: input.isProfilePrivate,
      });
    }
  }

  if (typeof input.weeklyGoalDays === "number" && Number.isFinite(input.weeklyGoalDays)) {
    const target = Math.max(2, Math.min(7, Math.round(input.weeklyGoalDays)));
    await db.insert(schema.weeklyGoals).values({
      userId: user.id,
      targetDaysPerWeek: target,
      effectiveFrom: getLocalTodayDateStr(),
    });
  }

  if (input.sandSports && input.sandSports.length > 0) {
    const nextSports = Array.from(new Set(input.sandSports));
    const [activeGoal] = await db
      .select()
      .from(schema.planningGoals)
      .where(
        and(
          eq(schema.planningGoals.userId, user.id),
          eq(schema.planningGoals.status, "active")
        )
      )
      .orderBy(desc(schema.planningGoals.updatedAt))
      .limit(1);
    if (activeGoal) {
      const prev = parseAreiaGoalMetadata(activeGoal.notes);
      const label =
        nextSports.length === 2
          ? "Futevôlei & Vôlei de Praia"
          : nextSports[0] === "footvolley"
            ? "Futevôlei"
            : "Vôlei de Praia";
      await db
        .update(schema.planningGoals)
        .set({
          modalityLabel: label,
          notes: serializeAreiaGoalMetadata({
            ...(prev ?? {
              schema: "areia_v1",
              priority: "principal",
              ctDays: [2, 4],
              physicalDays: [1, 3],
            }),
            sandSport: nextSports[0],
            sandSports: nextSports,
          }),
          updatedAt: new Date(),
        })
        .where(eq(schema.planningGoals.id, activeGoal.id));
    }
  }

  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/turma");
  revalidatePath("/perfil");
  revalidatePath("/ajustes");
  return { ok: true as const };
}
