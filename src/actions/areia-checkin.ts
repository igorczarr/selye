"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getLocalTodayDateStr } from "@/lib/date";
import {
  ALL_PAIN_REGIONS,
  EMPTY_PAIN_MAP,
  parseAreiaCheckinNotes,
  serializeAreiaCheckinNotes,
  type AreiaCheckinPayload,
  type AreiaPainMap,
  type PainImpact,
} from "@/core/areia/types";

export async function togglePlanChecklistExercise(input: {
  exerciseKey: string;
  title: string;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const [existing] = await db
    .select({ id: schema.planDailyCheckins.id, completed: schema.planDailyCheckins.completed })
    .from(schema.planDailyCheckins)
    .where(
      and(
        eq(schema.planDailyCheckins.userId, user.id),
        eq(schema.planDailyCheckins.localDate, todayStr),
        eq(schema.planDailyCheckins.commitmentKey, input.exerciseKey)
      )
    )
    .limit(1);

  if (existing) {
    const next = !existing.completed;
    await db
      .update(schema.planDailyCheckins)
      .set({ completed: next, completedAt: new Date() })
      .where(eq(schema.planDailyCheckins.id, existing.id));
    revalidatePath("/");
    return { ok: true as const, completed: next };
  }

  await db.insert(schema.planDailyCheckins).values({
    userId: user.id,
    localDate: todayStr,
    commitmentKey: input.exerciseKey,
    kind: "workout",
    title: input.title.slice(0, 120),
    eaSignedDelta: 0,
    completed: true,
  });
  revalidatePath("/");
  return { ok: true as const, completed: true };
}

export async function submitAreiaCheckin(input: {
  sleep: number;
  energy: number;
  body: number;
  focus: number;
  painMap: Partial<AreiaPainMap>;
  painImpact: PainImpact;
  painNote?: string;
}) {
  const user = await getOrCreateDemoUser();
  const todayStr = getLocalTodayDateStr();
  const safePain: AreiaPainMap = { ...EMPTY_PAIN_MAP };
  for (const r of ALL_PAIN_REGIONS) {
    const v = input.painMap[r];
    safePain[r] = v === 2 ? 2 : v === 1 ? 1 : 0;
  }
  const hasPain = ALL_PAIN_REGIONS.some((r) => safePain[r] > 0);
  const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n || 3)));
  const payload: AreiaCheckinPayload = {
    schema: "areia_checkin_v1",
    localDate: todayStr,
    sleep: clamp(input.sleep),
    energy: clamp(input.energy),
    body: clamp(input.body),
    focus: clamp(input.focus),
    painMap: safePain,
    painImpact: hasPain ? (input.painImpact === "none" ? "discomfort" : input.painImpact) : "none",
    painNote: input.painNote?.trim() ? input.painNote.trim().slice(0, 180) : undefined,
    adjustedWorkout: hasPain || input.painImpact === "affected_training" || input.painImpact === "stopped",
  };
  const score = Math.round(
    (payload.sleep * 0.3 + payload.energy * 0.25 + payload.body * 0.25 + payload.focus * 0.2) * 20
  );
  const recent = await db
    .select({ id: schema.bodyMetrics.id, notes: schema.bodyMetrics.notes })
    .from(schema.bodyMetrics)
    .where(
      and(
        eq(schema.bodyMetrics.userId, user.id),
        eq(schema.bodyMetrics.metricType, "areia_checkin")
      )
    )
    .orderBy(desc(schema.bodyMetrics.recordedAt))
    .limit(5);
  const existingToday = recent.find((r) => parseAreiaCheckinNotes(r.notes)?.localDate === todayStr);
  if (existingToday) {
    await db
      .update(schema.bodyMetrics)
      .set({
        valueNumeric: score,
        notes: serializeAreiaCheckinNotes(payload),
        recordedAt: new Date(),
      })
      .where(eq(schema.bodyMetrics.id, existingToday.id));
  } else {
    await db.insert(schema.bodyMetrics).values({
      userId: user.id,
      metricType: "areia_checkin",
      valueNumeric: score,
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
