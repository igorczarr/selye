"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { syncUserStreakFromActivity } from "./areia-streak";
import { getLocalTodayDateStr } from "@/lib/date";
import { calculateUnifiedSessionLoad } from "@/core/performance/training-load";
import {
  buildPublicTrainingShareSummary,
  buildTrainingSessionMetrics,
  getModalityLabelPt,
  type CourtIntensityCode,
  type MuscleFocusCode,
  type TrainingCategoryCode,
} from "@/core/areia/training-categories";

export interface RegisterCategorizedTrainingInput {
  categoryCode: TrainingCategoryCode;
  modalityCode: string;
  title?: string;
  durationMinutes: number;
  rpe: number;
  localDate?: string;
  distanceKm?: number | null;
  elevationM?: number | null;
  setsOrMatches?: number | null;
  courtIntensity?: CourtIntensityCode | null;
  muscleFocus?: MuscleFocusCode | null;
  setsCount?: number | null;
  reliefFeel?: number | null;
  dispositionPre?: number | null;
  bodyRecoveryFeel?: number | null;
  privateNotes?: string | null;
  shareToFeed?: boolean;
}

export async function registerCategorizedTrainingAction(
  input: RegisterCategorizedTrainingInput
) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const dateStr =
    input.localDate && /^\d{4}-\d{2}-\d{2}$/.test(input.localDate)
      ? input.localDate
      : todayStr;
  const durationMinutes = Math.max(5, Math.min(600, Math.round(input.durationMinutes || 40)));
  const rpe = Math.max(1, Math.min(10, Math.round(input.rpe || 6)));
  const title = input.title?.trim() || getModalityLabelPt(input.modalityCode);

  const loadUa = calculateUnifiedSessionLoad({
    durationMinutes,
    rpe,
    modalityCode: input.modalityCode,
    distanceKm: input.distanceKm ?? null,
  });

  const finishedAt =
    dateStr === todayStr ? new Date() : new Date(`${dateStr}T12:00:00Z`);
  const startedAt = new Date(finishedAt.getTime() - durationMinutes * 60_000);

  const [sportRow] = await db
    .select({ id: schema.sports.id })
    .from(schema.sports)
    .where(eq(schema.sports.code, input.modalityCode))
    .limit(1);

  const activityClass =
    input.categoryCode === "areia_quadra"
      ? "serious"
      : input.categoryCode === "forca_potencia" || input.categoryCode === "mobilidade_recuperacao"
        ? "complementary"
        : "casual";

  const [session] = await db
    .insert(schema.workoutSessions)
    .values({
      userId: user.id,
      title,
      modalityCode: input.modalityCode || "other",
      sportId: sportRow?.id ?? null,
      activityClass,
      sessionArchetypeCode: `cat_${input.categoryCode}`,
      status: "completed",
      startedAt,
      finishedAt,
      rpeSession: rpe,
      notes: input.privateNotes?.trim() || null,
      clientSessionId: `cat_${randomUUID()}`,
      timezone: "America/Sao_Paulo",
    })
    .returning();

  await db.insert(schema.activityEvents).values({
    userId: user.id,
    sessionId: session.id,
    source: "app_workout",
    activityClass,
    localDate: dateStr,
    durationMinutes,
    countsForStreak: true,
  });

  const metricRows = buildTrainingSessionMetrics({
    categoryCode: input.categoryCode,
    modalityCode: input.modalityCode,
    durationMinutes,
    rpe,
    loadUa,
    distanceKm: input.distanceKm,
    elevationM: input.elevationM,
    setsOrMatches: input.setsOrMatches,
    setsCount: input.setsCount,
    reliefFeel: input.reliefFeel,
    dispositionPre: input.dispositionPre,
    bodyRecoveryFeel: input.bodyRecoveryFeel,
  });

  if (metricRows.length > 0) {
    await db.insert(schema.sessionMetrics).values(
      metricRows.map((m) => ({
        sessionId: session.id,
        metricKey: m.metricKey,
        metricValue: m.metricValue,
        unit: m.unit,
      }))
    );
  }

  if (input.shareToFeed) {
    const publicText = buildPublicTrainingShareSummary({
      categoryCode: input.categoryCode,
      modalityCode: input.modalityCode,
      title,
      durationMinutes,
      rpe,
      distanceKm: input.distanceKm,
      elevationM: input.elevationM,
      setsOrMatches: input.setsOrMatches,
      courtIntensity: input.courtIntensity,
      muscleFocus: input.muscleFocus,
      setsCount: input.setsCount,
      dispositionPre: input.dispositionPre,
      bodyRecoveryFeel: input.bodyRecoveryFeel,
      privateNotes: input.privateNotes,
    });
    await db.insert(schema.posts).values({
      userId: user.id,
      sessionId: session.id,
      postType: "activity_checkin",
      contentText: publicText,
      visibility: "followers",
    });
  }

  await syncUserStreakFromActivity(user.id, todayStr);
  revalidatePath("/");
  revalidatePath("/plano");
  revalidatePath("/perfil");
  revalidatePath("/turma");
  return { ok: true as const, sessionId: session.id, loadUa, title };
}

export async function startCategorizedLiveTrainingAction(input: {
  categoryCode: TrainingCategoryCode;
  modalityCode: string;
  title?: string;
  dispositionPre?: number | null;
}) {
  const user = await getOrCreateDemoUser();
  const [existing] = await db
    .select({ id: schema.workoutSessions.id, title: schema.workoutSessions.title })
    .from(schema.workoutSessions)
    .where(
      and(
        eq(schema.workoutSessions.userId, user.id),
        inArray(schema.workoutSessions.status, ["in_progress", "paused"])
      )
    )
    .limit(1);

  if (existing) {
    return { ok: true as const, sessionId: existing.id, alreadyActive: true };
  }

  const title = input.title?.trim() || getModalityLabelPt(input.modalityCode);
  const [session] = await db
    .insert(schema.workoutSessions)
    .values({
      userId: user.id,
      title,
      modalityCode: input.modalityCode || "other",
      activityClass: input.categoryCode === "areia_quadra" ? "serious" : "complementary",
      sessionArchetypeCode: `cat_${input.categoryCode}`,
      status: "in_progress",
      startedAt: new Date(),
      clientSessionId: `live_cat_${randomUUID()}`,
      timezone: "America/Sao_Paulo",
    })
    .returning();

  if (
    typeof input.dispositionPre === "number" &&
    Number.isFinite(input.dispositionPre) &&
    input.dispositionPre >= 1 &&
    input.dispositionPre <= 5
  ) {
    await db.insert(schema.sessionMetrics).values({
      sessionId: session.id,
      metricKey: "disposition_pre",
      metricValue: Math.round(input.dispositionPre),
      unit: "score_5",
    });
  }

  revalidatePath("/");
  return { ok: true as const, sessionId: session.id, alreadyActive: false };
}
