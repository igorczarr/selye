"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getLocalTodayDateStr } from "@/lib/date";
import {
  buildAnnualConsistencySummary,
  type AnnualConsistencySummary,
} from "@/core/areia/activity-consistency";

async function collectUserActiveDates(userId: string): Promise<{
  dates: string[];
  targetDaysPerWeek: number;
}> {
  const [activityRows, sessionRows, goalRows] = await Promise.all([
    db
      .select({
        localDate: schema.activityEvents.localDate,
        countsForStreak: schema.activityEvents.countsForStreak,
      })
      .from(schema.activityEvents)
      .where(eq(schema.activityEvents.userId, userId)),
    db
      .select({
        startedAt: schema.workoutSessions.startedAt,
        finishedAt: schema.workoutSessions.finishedAt,
      })
      .from(schema.workoutSessions)
      .where(
        and(
          eq(schema.workoutSessions.userId, userId),
          eq(schema.workoutSessions.status, "completed")
        )
      ),
    db
      .select({ targetDaysPerWeek: schema.weeklyGoals.targetDaysPerWeek })
      .from(schema.weeklyGoals)
      .where(eq(schema.weeklyGoals.userId, userId))
      .limit(1),
  ]);

  const dateSet = new Set<string>();
  for (const act of activityRows) {
    if (act.countsForStreak && act.localDate) {
      dateSet.add(String(act.localDate).slice(0, 10));
    }
  }
  for (const sess of sessionRows) {
    const dt = getLocalTodayDateStr(new Date(sess.finishedAt ?? sess.startedAt));
    dateSet.add(dt);
  }

  return {
    dates: Array.from(dateSet).sort(),
    targetDaysPerWeek: goalRows[0]?.targetDaysPerWeek ?? 3,
  };
}

export async function getAnnualConsistencyForUser(
  userId: string,
  todayStr?: string
): Promise<AnnualConsistencySummary> {
  const resolvedToday = todayStr ?? getLocalTodayDateStr();
  const { dates, targetDaysPerWeek } = await collectUserActiveDates(userId);
  return buildAnnualConsistencySummary(dates, targetDaysPerWeek, resolvedToday);
}

/**
 * Recalcula e persiste a tabela `streaks` sempre que uma atividade é concluída
 * (ficha de treino, treino rápido do plano ou jogo em 20s).
 */
export async function syncUserStreakFromActivity(
  userId: string,
  todayStr?: string
): Promise<AnnualConsistencySummary> {
  const resolvedToday = todayStr ?? getLocalTodayDateStr();
  const summary = await getAnnualConsistencyForUser(userId, resolvedToday);
  const { dates } = await collectUserActiveDates(userId);
  const lastActiveDate = dates.length > 0 ? dates[dates.length - 1] : null;
  const now = new Date();

  const [existing] = await db
    .select({
      id: schema.streaks.id,
      bestDailyStreak: schema.streaks.bestDailyStreak,
      bestWeeklyStreak: schema.streaks.bestWeeklyStreak,
    })
    .from(schema.streaks)
    .where(eq(schema.streaks.userId, userId))
    .limit(1);

  if (existing) {
    await db
      .update(schema.streaks)
      .set({
        currentDailyStreak: summary.currentDailyStreak,
        bestDailyStreak: Math.max(existing.bestDailyStreak, summary.bestDailyStreak),
        currentWeeklyStreak: summary.currentWeeklyStreak,
        bestWeeklyStreak: Math.max(existing.bestWeeklyStreak, summary.bestWeeklyStreak),
        lastActiveDate,
        lastCalculatedAt: now,
        updatedAt: now,
      })
      .where(eq(schema.streaks.id, existing.id));
  } else {
    await db.insert(schema.streaks).values({
      userId,
      currentDailyStreak: summary.currentDailyStreak,
      bestDailyStreak: summary.bestDailyStreak,
      currentWeeklyStreak: summary.currentWeeklyStreak,
      bestWeeklyStreak: summary.bestWeeklyStreak,
      lastActiveDate,
      lastCalculatedAt: now,
      updatedAt: now,
    });
  }

  return summary;
}
