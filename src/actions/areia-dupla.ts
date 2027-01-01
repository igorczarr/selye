"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getLocalTodayDateStr } from "@/lib/date";
import { diffDaysBetweenLocalDates } from "@/core/areia/championship-planner";
import {
  sanitizePartnerSnapshotForDupla,
  type SanitizedPartnerSnapshot,
} from "@/core/areia/sand-voice";
import {
  parseAreiaCheckinNotes,
  type CourtReactionCode,
  type PartnerDayStatus,
} from "@/core/areia/types";

export interface DuplaSummaryDto {
  teamId: string | null;
  inviteCode: string | null;
  partner: SanitizedPartnerSnapshot | null;
  recentReactionPt: string | null;
}

/**
 * Busca a dupla ativa do atleta retornando EXCLUSIVAMENTE status sanitizado (zero dor).
 */
export async function getPartnerDuplaSummaryForUser(userId: string): Promise<DuplaSummaryDto> {
  const memberships = await db
    .select({
      teamId: schema.teams.id,
      slug: schema.teams.slug,
    })
    .from(schema.teamMemberships)
    .innerJoin(schema.teams, eq(schema.teamMemberships.teamId, schema.teams.id))
    .where(and(eq(schema.teamMemberships.userId, userId), eq(schema.teamMemberships.status, "active")));

  const duplaTeam = memberships.find((m) => m.slug.startsWith("dupla-"));
  if (!duplaTeam) {
    return { teamId: null, inviteCode: null, partner: null, recentReactionPt: null };
  }

  const [invRow, membersRows, reactionPosts] = await Promise.all([
    db
      .select({ inviteCode: schema.teamInvitations.inviteCode })
      .from(schema.teamInvitations)
      .where(and(eq(schema.teamInvitations.teamId, duplaTeam.teamId), eq(schema.teamInvitations.status, "active")))
      .limit(1),
    db
      .select({ userId: schema.users.id, name: schema.users.name })
      .from(schema.teamMemberships)
      .innerJoin(schema.users, eq(schema.teamMemberships.userId, schema.users.id))
      .where(and(eq(schema.teamMemberships.teamId, duplaTeam.teamId), eq(schema.teamMemberships.status, "active"))),
    db
      .select({ userId: schema.posts.userId, contentText: schema.posts.contentText })
      .from(schema.posts)
      .where(and(eq(schema.posts.teamId, duplaTeam.teamId), eq(schema.posts.postType, "partner_ping")))
      .orderBy(desc(schema.posts.createdAt))
      .limit(1),
  ]);

  const partnerRow = membersRows.find((m) => m.userId !== userId) ?? null;
  if (!partnerRow) {
    return {
      teamId: duplaTeam.teamId,
      inviteCode: invRow[0]?.inviteCode ?? null,
      partner: null,
      recentReactionPt: null,
    };
  }

  const todayStr = getLocalTodayDateStr();
  const [partnerSessions, partnerCheckins, partnerGoals] = await Promise.all([
    db
      .select({
        startedAt: schema.workoutSessions.startedAt,
        finishedAt: schema.workoutSessions.finishedAt,
        sessionArchetypeCode: schema.workoutSessions.sessionArchetypeCode,
      })
      .from(schema.workoutSessions)
      .where(and(eq(schema.workoutSessions.userId, partnerRow.userId), eq(schema.workoutSessions.status, "completed")))
      .orderBy(desc(schema.workoutSessions.finishedAt))
      .limit(5),
    db
      .select({ notes: schema.bodyMetrics.notes })
      .from(schema.bodyMetrics)
      .where(and(eq(schema.bodyMetrics.userId, partnerRow.userId), eq(schema.bodyMetrics.metricType, "areia_checkin")))
      .orderBy(desc(schema.bodyMetrics.recordedAt))
      .limit(3),
    db
      .select({ targetDate: schema.planningGoals.targetDate })
      .from(schema.planningGoals)
      .where(and(eq(schema.planningGoals.userId, partnerRow.userId), eq(schema.planningGoals.status, "active")))
      .orderBy(desc(schema.planningGoals.updatedAt))
      .limit(1),
  ]);

  const sessionToday = partnerSessions.find((s) => {
    const dt = s.finishedAt ? getLocalTodayDateStr(new Date(s.finishedAt)) : getLocalTodayDateStr(new Date(s.startedAt));
    return dt === todayStr;
  });
  const checkinToday = partnerCheckins
    .map((c) => parseAreiaCheckinNotes(c.notes))
    .find((p) => p && p.localDate === todayStr);

  let status: PartnerDayStatus = "pendente";
  if (sessionToday) {
    status = sessionToday.sessionArchetypeCode === "sand_adjusted" ? "ajustou" : "treinou";
  } else if (checkinToday?.adjustedWorkout) {
    status = checkinToday.painImpact === "stopped" ? "descansou" : "ajustou";
  }

  const targetDate = partnerGoals[0]?.targetDate ? String(partnerGoals[0].targetDate).slice(0, 10) : null;
  const daysUntil = targetDate ? diffDaysBetweenLocalDates(todayStr, targetDate) : null;
  const lastPing = reactionPosts[0];

  return {
    teamId: duplaTeam.teamId,
    inviteCode: invRow[0]?.inviteCode ?? null,
    partner: sanitizePartnerSnapshotForDupla({
      partnerUserId: partnerRow.userId,
      partnerName: partnerRow.name,
      status,
      championshipTargetDate: targetDate,
      daysUntilChampionship: daysUntil,
    }),
    recentReactionPt: lastPing && lastPing.userId !== userId && lastPing.contentText ? lastPing.contentText : null,
  };
}

export async function createOrGetDuplaInvite() {
  const user = await getOrCreateDemoUser();
  const existing = await getPartnerDuplaSummaryForUser(user.id);
  if (existing.teamId && existing.inviteCode) {
    return { teamId: existing.teamId, inviteCode: existing.inviteCode };
  }

  const inviteCode = `DUPLA-${randomBytes(3).toString("hex").toUpperCase()}`;
  const [team] = await db
    .insert(schema.teams)
    .values({
      name: `Dupla de ${user.name.split(/\s+/)[0] || "Areia"}`,
      slug: `dupla-${randomBytes(4).toString("hex")}`,
      description: "Dupla fechada no Selye Areia",
      ownerId: user.id,
      privacy: "invite_only",
    })
    .returning();

  await db.insert(schema.teamMemberships).values({
    teamId: team.id,
    userId: user.id,
    role: "owner",
    status: "active",
  });

  await db.insert(schema.teamInvitations).values({
    teamId: team.id,
    inviterId: user.id,
    inviteCode,
    inviteType: "link",
    maxUses: 2,
    status: "active",
  });

  revalidatePath("/turma");
  revalidatePath("/");
  return { teamId: team.id, inviteCode };
}

export async function joinByInviteCode(codeRaw: string) {
  const user = await getOrCreateDemoUser();
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false as const, error: "Digite um código de convite." };

  const [inv] = await db
    .select()
    .from(schema.teamInvitations)
    .where(and(eq(schema.teamInvitations.inviteCode, code), eq(schema.teamInvitations.status, "active")))
    .limit(1);
  if (!inv) return { ok: false as const, error: "Código não encontrado ou encerrado." };

  const [team] = await db.select().from(schema.teams).where(eq(schema.teams.id, inv.teamId)).limit(1);
  if (!team) return { ok: false as const, error: "Grupo não encontrado." };

  const activeMembers = await db
    .select({ userId: schema.teamMemberships.userId })
    .from(schema.teamMemberships)
    .where(and(eq(schema.teamMemberships.teamId, team.id), eq(schema.teamMemberships.status, "active")));

  if (activeMembers.some((m) => m.userId === user.id)) {
    return { ok: true as const, kind: team.slug.startsWith("dupla-") ? "dupla" : "ct", name: team.name };
  }
  if (team.slug.startsWith("dupla-") && activeMembers.length >= 2) {
    return { ok: false as const, error: "Essa dupla já está completa (2 atletas)." };
  }

  await db.insert(schema.teamMemberships).values({
    teamId: team.id,
    userId: user.id,
    role: "athlete",
    status: "active",
  });
  await db
    .update(schema.teamInvitations)
    .set({ usedCount: inv.usedCount + 1 })
    .where(eq(schema.teamInvitations.id, inv.id));

  revalidatePath("/turma");
  revalidatePath("/");
  return { ok: true as const, kind: team.slug.startsWith("dupla-") ? "dupla" : "ct", name: team.name };
}

export async function sendPartnerReaction(reaction: CourtReactionCode) {
  const user = await getOrCreateDemoUser();
  const dupla = await getPartnerDuplaSummaryForUser(user.id);
  if (!dupla.teamId) return { ok: false as const };
  const label = reaction === "bora" ? "Bora!" : reaction === "voou" ? "Voou" : "Tamo junto";
  await db.insert(schema.posts).values({
    userId: user.id,
    teamId: dupla.teamId,
    postType: "partner_ping",
    contentText: label,
    visibility: "team_only",
  });
  revalidatePath("/");
  revalidatePath("/turma");
  return { ok: true as const };
}
