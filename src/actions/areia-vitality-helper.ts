import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  computeSelyeVitalityIndex,
  type SelyeVitalitySnapshot,
} from "@/core/areia/health-vitality";
import type { HealthyHabitsSnapshot } from "@/core/habits/healthy-habits-catalog";
import { getUserHealthyHabitsSnapshot } from "./habits";

export async function getHabitTrackerPreferences(userId: string): Promise<{
  habitTrackerEnabled: boolean;
  showDailyHabitsOnHome: boolean;
}> {
  const rows = await db
    .select({
      category: schema.notificationPreferences.category,
      channelInApp: schema.notificationPreferences.channelInApp,
    })
    .from(schema.notificationPreferences)
    .where(
      and(
        eq(schema.notificationPreferences.userId, userId),
        inArray(schema.notificationPreferences.category, ["habit_tracker", "home_habits"])
      )
    );

  const map = new Map(rows.map((r) => [r.category, r.channelInApp]));
  return {
    habitTrackerEnabled: map.get("habit_tracker") ?? false,
    showDailyHabitsOnHome: map.get("home_habits") ?? false,
  };
}

export async function loadUserVitalitySnapshot(params: {
  userId: string;
  todayCheckin?: { sleep: number; energy: number; body: number; focus: number } | null;
  healthyHabits?: HealthyHabitsSnapshot;
}): Promise<{
  habitTrackerEnabled: boolean;
  showDailyHabitsOnHome: boolean;
  vitality: SelyeVitalitySnapshot;
}> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

  const [prefs, habitsSnap, recentMetrics] = await Promise.all([
    getHabitTrackerPreferences(params.userId),
    params.healthyHabits
      ? Promise.resolve(params.healthyHabits)
      : getUserHealthyHabitsSnapshot(params.userId),
    db
      .select({
        metricValue: schema.sessionMetrics.metricValue,
      })
      .from(schema.sessionMetrics)
      .innerJoin(
        schema.workoutSessions,
        eq(schema.sessionMetrics.sessionId, schema.workoutSessions.id)
      )
      .where(
        and(
          eq(schema.workoutSessions.userId, params.userId),
          inArray(schema.sessionMetrics.metricKey, ["disposition_pre", "body_recovery_feel"]),
          gte(schema.workoutSessions.finishedAt, sevenDaysAgo)
        )
      )
      .orderBy(desc(schema.sessionMetrics.createdAt))
      .limit(30),
  ]);

  const validValues = recentMetrics
    .map((m) => m.metricValue)
    .filter((v) => Number.isFinite(v) && v >= 1 && v <= 5);
  const recentDispositionAvg =
    validValues.length > 0
      ? validValues.reduce((sum, v) => sum + v, 0) / validValues.length
      : null;

  const vitality = computeSelyeVitalityIndex({
    healthyHabits: habitsSnap,
    todayCheckin: params.todayCheckin ?? null,
    recentDispositionAvg,
  });

  return {
    habitTrackerEnabled: prefs.habitTrackerEnabled,
    showDailyHabitsOnHome: prefs.showDailyHabitsOnHome,
    vitality,
  };
}
