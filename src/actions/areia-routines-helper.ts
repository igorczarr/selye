"use server";

import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import type { RoutineExerciseSummary, RoutineQuickOption } from "./areia-types";

export async function loadRoutineQuickOptions(userId: string): Promise<RoutineQuickOption[]> {
  const programs = await db
    .select({
      id: schema.trainingPrograms.id,
      title: schema.trainingPrograms.title,
      modalityCode: schema.trainingPrograms.modalityCode,
    })
    .from(schema.trainingPrograms)
    .where(and(eq(schema.trainingPrograms.creatorUserId, userId), eq(schema.trainingPrograms.isArchived, false)))
    .limit(20);

  if (programs.length === 0) return [];
  const programIds = programs.map((p) => p.id);
  const versions = await db
    .select({ id: schema.programVersions.id, programId: schema.programVersions.programId })
    .from(schema.programVersions)
    .where(inArray(schema.programVersions.programId, programIds));
  const versionIds = versions.map((v) => v.id);
  const templates =
    versionIds.length > 0
      ? await db
          .select({
            id: schema.workoutTemplates.id,
            programVersionId: schema.workoutTemplates.programVersionId,
            dayOfWeek: schema.workoutTemplates.dayOfWeek,
            orderIndex: schema.workoutTemplates.orderIndex,
          })
          .from(schema.workoutTemplates)
          .where(inArray(schema.workoutTemplates.programVersionId, versionIds))
          .orderBy(asc(schema.workoutTemplates.orderIndex))
      : [];
  const templateIds = templates.map((t) => t.id);
  const prescs =
    templateIds.length > 0
      ? await db
          .select({
            id: schema.templatePrescriptions.id,
            templateId: schema.templatePrescriptions.templateId,
            targetSets: schema.templatePrescriptions.targetSets,
            targetReps: schema.templatePrescriptions.targetReps,
            restSeconds: schema.templatePrescriptions.restSeconds,
            notes: schema.templatePrescriptions.notes,
            orderIndex: schema.templatePrescriptions.orderIndex,
            exerciseNamePt: schema.exercises.namePt,
          })
          .from(schema.templatePrescriptions)
          .innerJoin(schema.exercises, eq(schema.templatePrescriptions.exerciseId, schema.exercises.id))
          .where(inArray(schema.templatePrescriptions.templateId, templateIds))
          .orderBy(asc(schema.templatePrescriptions.orderIndex))
      : [];

  return programs.map((prog) => {
    const progVersionIds = new Set(versions.filter((v) => v.programId === prog.id).map((v) => v.id));
    const progTemplates = templates.filter((t) => progVersionIds.has(t.programVersionId));
    const firstTemplate = progTemplates[0];
    const exercises: RoutineExerciseSummary[] = firstTemplate
      ? prescs
          .filter((p) => p.templateId === firstTemplate.id)
          .map((p) => ({
            id: p.id,
            namePt: p.exerciseNamePt,
            targetSets: p.targetSets ?? null,
            targetReps: p.targetReps ?? null,
            restSeconds: p.restSeconds ?? null,
            notes: p.notes ?? null,
          }))
      : [];
    return {
      id: prog.id,
      title: prog.title,
      modalityCode: prog.modalityCode,
      dayOfWeek: firstTemplate?.dayOfWeek ?? null,
      exerciseCount: exercises.length,
      primaryTemplateId: firstTemplate?.id ?? null,
      exercises,
    };
  });
}

export async function syncRoutineTemplateDayOfWeek(input: {
  userId: string;
  jsDay: number;
  routineId: string | null;
  previousRoutineId?: string | null;
}): Promise<void> {
  const programs = await db
    .select({ id: schema.trainingPrograms.id })
    .from(schema.trainingPrograms)
    .where(and(eq(schema.trainingPrograms.creatorUserId, input.userId), eq(schema.trainingPrograms.isArchived, false)));

  if (programs.length === 0) return;
  const programIds = programs.map((p) => p.id);
  const versions = await db
    .select({ id: schema.programVersions.id, programId: schema.programVersions.programId })
    .from(schema.programVersions)
    .where(inArray(schema.programVersions.programId, programIds));
  if (versions.length === 0) return;

  const versionIds = versions.map((v) => v.id);
  const templates = await db
    .select({
      id: schema.workoutTemplates.id,
      programVersionId: schema.workoutTemplates.programVersionId,
      dayOfWeek: schema.workoutTemplates.dayOfWeek,
      orderIndex: schema.workoutTemplates.orderIndex,
    })
    .from(schema.workoutTemplates)
    .where(inArray(schema.workoutTemplates.programVersionId, versionIds))
    .orderBy(asc(schema.workoutTemplates.orderIndex));

  const templateIdsToClear = new Set<string>();
  for (const t of templates) {
    if (t.dayOfWeek === input.jsDay) templateIdsToClear.add(t.id);
  }
  if (input.previousRoutineId && input.previousRoutineId !== input.routineId) {
    const prevVersionIds = new Set(
      versions.filter((v) => v.programId === input.previousRoutineId).map((v) => v.id)
    );
    for (const t of templates) {
      if (prevVersionIds.has(t.programVersionId) && t.dayOfWeek === input.jsDay) {
        templateIdsToClear.add(t.id);
      }
    }
  }

  if (templateIdsToClear.size > 0) {
    await db
      .update(schema.workoutTemplates)
      .set({ dayOfWeek: null })
      .where(inArray(schema.workoutTemplates.id, Array.from(templateIdsToClear)));
  }

  if (input.routineId) {
    const targetVersionIds = new Set(
      versions.filter((v) => v.programId === input.routineId).map((v) => v.id)
    );
    const firstTarget = templates.find((t) => targetVersionIds.has(t.programVersionId));
    if (firstTarget) {
      await db
        .update(schema.workoutTemplates)
        .set({ dayOfWeek: input.jsDay })
        .where(eq(schema.workoutTemplates.id, firstTarget.id));
    }
  }
}
