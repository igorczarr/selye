import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendPushToUser } from "@/lib/web-push";
import { getPartnerDuplaSummaryForUser } from "./areia-dupla";
import { diffDaysBetweenLocalDates } from "@/core/areia/championship-planner";
import { parseAreiaGoalMetadata } from "@/core/areia/types";
import { selectDailyAutoNotification } from "@/core/areia/sand-notifications";

function getLocalClockInSaoPaulo(now: Date): { dateStr: string; hour: number; jsDay: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(now);

  const lookup = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const dateStr = `${lookup("year")}-${lookup("month")}-${lookup("day")}`;
  const rawHour = Number(lookup("hour"));
  const hour = Number.isFinite(rawHour) ? rawHour % 24 : 12;
  const wkMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return { dateStr, hour, jsDay: wkMap[lookup("weekday")] ?? 1 };
}

export interface DailyAutoDispatchResult {
  status: "sent" | "skipped_already_sent" | "skipped_quiet_hours" | "no_trigger" | "failed";
  sent: number;
  skippedQuietHours: number;
  failed: number;
}

export async function dispatchDailyAutoPushForUser(
  userId: string,
  now: Date = new Date()
): Promise<DailyAutoDispatchResult> {
  const { dateStr: todayStr, hour: localHour, jsDay } = getLocalClockInSaoPaulo(now);
  const autoCategory = `daily_auto:${todayStr}`;

  const [existingAuto, goalRows, sessionRows, prefRows, dupla] = await Promise.all([
    db
      .select({ id: schema.notifications.id })
      .from(schema.notifications)
      .where(
        and(
          eq(schema.notifications.userId, userId),
          eq(schema.notifications.category, autoCategory)
        )
      )
      .limit(1),
    db
      .select({
        targetDate: schema.planningGoals.targetDate,
        notes: schema.planningGoals.notes,
        preferredWorkoutDays: schema.planningGoals.preferredWorkoutDays,
      })
      .from(schema.planningGoals)
      .where(
        and(
          eq(schema.planningGoals.userId, userId),
          eq(schema.planningGoals.status, "active")
        )
      )
      .orderBy(desc(schema.planningGoals.updatedAt))
      .limit(2),
    db
      .select({
        sessionArchetypeCode: schema.workoutSessions.sessionArchetypeCode,
        startedAt: schema.workoutSessions.startedAt,
        finishedAt: schema.workoutSessions.finishedAt,
      })
      .from(schema.workoutSessions)
      .where(
        and(
          eq(schema.workoutSessions.userId, userId),
          eq(schema.workoutSessions.status, "completed")
        )
      )
      .orderBy(desc(schema.workoutSessions.finishedAt))
      .limit(10),
    db
      .select({
        category: schema.notificationPreferences.category,
        channelPush: schema.notificationPreferences.channelPush,
      })
      .from(schema.notificationPreferences)
      .where(eq(schema.notificationPreferences.userId, userId)),
    getPartnerDuplaSummaryForUser(userId),
  ]);

  if (existingAuto.length > 0) {
    return { status: "skipped_already_sent", sent: 0, skippedQuietHours: 0, failed: 0 };
  }

  const activeGoal = goalRows.find((g) => parseAreiaGoalMetadata(g.notes) !== null) ?? goalRows[0] ?? null;
  const meta = parseAreiaGoalMetadata(activeGoal?.notes);
  const targetDate = activeGoal?.targetDate ? String(activeGoal.targetDate).slice(0, 10) : null;
  const daysUntilChampionship = targetDate ? diffDaysBetweenLocalDates(todayStr, targetDate) : null;
  const ctDays = meta?.ctDays ?? [2, 4];
  const physicalDays = meta?.physicalDays ?? activeGoal?.preferredWorkoutDays ?? [1, 3];
  const hasSessionToday = ctDays.includes(jsDay) || physicalDays.includes(jsDay);

  const todaySessions = sessionRows.filter((s) => {
    const dt = new Date(s.finishedAt ?? s.startedAt);
    return getLocalClockInSaoPaulo(dt).dateStr === todayStr;
  });
  const athleteTrainedToday = todaySessions.length > 0;
  const matchLoggedToday = todaySessions.some(
    (s) => s.sessionArchetypeCode === "sand_match" || s.sessionArchetypeCode === "sand_baba"
  );

  const duplaPref = prefRows.find((p) => p.category === "dupla");
  const duplaNotificationsEnabled = duplaPref?.channelPush ?? true;
  const partnerTrainedToday = dupla.partner?.status === "treinou";

  const payload = selectDailyAutoNotification({
    localHour,
    alreadySentAutoToday: false,
    daysUntilChampionship,
    hasSessionToday,
    athleteTrainedToday,
    partnerTrainedToday,
    partnerFirstName: dupla.partner?.partnerFirstName ?? null,
    duplaNotificationsEnabled,
    isCtOrMatchDayEvening: ctDays.includes(jsDay) && localHour >= 19,
    matchLoggedToday,
  });

  if (!payload) {
    if (localHour >= 22 || localHour < 7) {
      return { status: "skipped_quiet_hours", sent: 0, skippedQuietHours: 1, failed: 0 };
    }
    return { status: "no_trigger", sent: 0, skippedQuietHours: 0, failed: 0 };
  }

  const pushRes = await sendPushToUser(
    userId,
    { title: payload.title, body: payload.body, url: payload.url, tag: payload.tag },
    { bypassQuietHours: false }
  );

  if (pushRes.sent > 0) {
    await db.insert(schema.notifications).values({
      userId,
      category: autoCategory,
      title: payload.title,
      body: payload.body,
      actionUrl: payload.url,
      isRead: false,
    });
    return { status: "sent", sent: pushRes.sent, skippedQuietHours: pushRes.skippedQuietHours, failed: pushRes.failed };
  }

  if (pushRes.skippedQuietHours > 0) {
    return { status: "skipped_quiet_hours", sent: 0, skippedQuietHours: pushRes.skippedQuietHours, failed: pushRes.failed };
  }
  return { status: "failed", sent: 0, skippedQuietHours: 0, failed: pushRes.failed };
}
