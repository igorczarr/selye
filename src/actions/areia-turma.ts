"use server";

import { randomBytes } from "node:crypto";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { getPartnerDuplaSummaryForUser, type DuplaSummaryDto } from "./areia-dupla";
import { buildCtNoticeNotification } from "@/core/areia/sand-notifications";
import type { CourtReactionCode, CtPostKind } from "@/core/areia/types";

const COACH_ROLES = new Set(["owner", "head_coach", "coach"]);

export interface CtMuralPostDto {
  id: string;
  ctId: string;
  authorId: string;
  authorName: string;
  kind: CtPostKind;
  title: string;
  body: string;
  createdAt: string;
  reactions: Record<CourtReactionCode, number>;
  myReaction: CourtReactionCode | null;
}

export interface CtSpaceDto {
  id: string;
  name: string;
  location: string | null;
  inviteCode: string | null;
  isCoach: boolean;
  membersCount: number;
  posts: CtMuralPostDto[];
}

export interface TurmaSnapshotDto {
  currentUserId: string;
  dupla: DuplaSummaryDto;
  cts: CtSpaceDto[];
}

function parseCtPostContent(raw: string | null): { title: string; body: string } {
  if (!raw) return { title: "Publicação da turma", body: "" };
  const idx = raw.indexOf("\n");
  if (idx === -1) return { title: raw.trim(), body: "" };
  return { title: raw.slice(0, idx).trim(), body: raw.slice(idx + 1).trim() };
}

function isCtPostKind(raw: string): raw is CtPostKind {
  return raw === "ct_workout" || raw === "ct_notice" || raw === "ct_challenge";
}

function isCourtReaction(raw: string): raw is CourtReactionCode {
  return raw === "bora" || raw === "voou" || raw === "tamo_junto";
}

async function getBlockedUserIds(userId: string): Promise<Set<string>> {
  const rows = await db
    .select({ blocker: schema.userBlocks.blockerUserId, blocked: schema.userBlocks.blockedUserId })
    .from(schema.userBlocks)
    .where(or(eq(schema.userBlocks.blockerUserId, userId), eq(schema.userBlocks.blockedUserId, userId)));
  const set = new Set<string>();
  for (const r of rows) {
    if (r.blocker !== userId) set.add(r.blocker);
    if (r.blocked !== userId) set.add(r.blocked);
  }
  return set;
}

export async function createCtSpace(input: { name: string; location?: string }) {
  const user = await getOrCreateDemoUser();
  const cleanName = input.name.trim();
  if (cleanName.length < 2) return { ok: false as const, error: "Informe o nome do CT." };

  const inviteCode = `CT-${randomBytes(3).toString("hex").toUpperCase()}`;
  const [team] = await db
    .insert(schema.teams)
    .values({
      name: cleanName,
      slug: `ct-${randomBytes(4).toString("hex")}`,
      location: input.location?.trim() || null,
      description: "Mural fechado da turma do CT",
      ownerId: user.id,
      privacy: "invite_only",
    })
    .returning();

  await db.insert(schema.teamMemberships).values({
    teamId: team.id,
    userId: user.id,
    role: "head_coach",
    status: "active",
  });
  await db.insert(schema.teamInvitations).values({
    teamId: team.id,
    inviterId: user.id,
    inviteCode,
    inviteType: "link",
    status: "active",
  });

  revalidatePath("/turma");
  return { ok: true as const, ctId: team.id, inviteCode };
}

export async function publishCtMuralPost(input: {
  ctId: string;
  kind: CtPostKind;
  title: string;
  body: string;
}) {
  const user = await getOrCreateDemoUser();
  const [membership] = await db
    .select({ role: schema.teamMemberships.role })
    .from(schema.teamMemberships)
    .where(
      and(
        eq(schema.teamMemberships.teamId, input.ctId),
        eq(schema.teamMemberships.userId, user.id),
        eq(schema.teamMemberships.status, "active")
      )
    )
    .limit(1);

  if (!membership || !COACH_ROLES.has(membership.role)) {
    return {
      ok: false as const,
      error: "Só o professor do CT pode publicar treinos, avisos e desafios.",
    };
  }

  const title = input.title.trim();
  const body = input.body.trim();
  if (!title) return { ok: false as const, error: "Escreva um título curto." };

  const [post] = await db
    .insert(schema.posts)
    .values({
      userId: user.id,
      teamId: input.ctId,
      postType: input.kind,
      contentText: body ? `${title}\n${body}` : title,
      visibility: "team_only",
    })
    .returning();

  if (input.kind === "ct_notice") {
    const [ctRow] = await db.select({ name: schema.teams.name }).from(schema.teams).where(eq(schema.teams.id, input.ctId)).limit(1);
    const members = await db
      .select({ userId: schema.teamMemberships.userId })
      .from(schema.teamMemberships)
      .where(and(eq(schema.teamMemberships.teamId, input.ctId), eq(schema.teamMemberships.status, "active")));
    const notice = buildCtNoticeNotification(ctRow?.name ?? "Seu CT", title);
    const targets = members.filter((m) => m.userId !== user.id);
    if (targets.length > 0) {
      await db.insert(schema.notifications).values(
        targets.map((m) => ({
          userId: m.userId,
          category: "team",
          title: notice.title,
          body: notice.body,
          actionUrl: notice.url,
        }))
      );
    }
  }

  revalidatePath("/turma");
  return { ok: true as const, postId: post.id };
}

export async function toggleCourtReaction(postId: string, reaction: CourtReactionCode) {
  const user = await getOrCreateDemoUser();
  const [existing] = await db
    .select()
    .from(schema.reactions)
    .where(and(eq(schema.reactions.postId, postId), eq(schema.reactions.userId, user.id)))
    .limit(1);

  if (existing) {
    if (existing.reactionType === reaction) {
      await db.delete(schema.reactions).where(eq(schema.reactions.id, existing.id));
    } else {
      await db.update(schema.reactions).set({ reactionType: reaction }).where(eq(schema.reactions.id, existing.id));
    }
  } else {
    await db.insert(schema.reactions).values({ postId, userId: user.id, reactionType: reaction });
  }
  revalidatePath("/turma");
}

export async function blockTurmaMember(targetUserId: string) {
  const user = await getOrCreateDemoUser();
  if (user.id === targetUserId) return;
  const [existing] = await db
    .select({ id: schema.userBlocks.id })
    .from(schema.userBlocks)
    .where(and(eq(schema.userBlocks.blockerUserId, user.id), eq(schema.userBlocks.blockedUserId, targetUserId)))
    .limit(1);
  if (!existing) {
    await db.insert(schema.userBlocks).values({ blockerUserId: user.id, blockedUserId: targetUserId });
  }
  revalidatePath("/turma");
}

export async function reportTurmaItem(input: { targetType: "post" | "user"; targetId: string; reason: string }) {
  const user = await getOrCreateDemoUser();
  await db.insert(schema.moderationReports).values({
    reporterUserId: user.id,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason.trim() || "Conteúdo impróprio",
    status: "pending",
  });
  revalidatePath("/turma");
  return { ok: true as const };
}

export async function getTurmaSnapshot(): Promise<TurmaSnapshotDto> {
  await connection();
  const user = await getOrCreateDemoUser();
  const [dupla, memberships, blocked] = await Promise.all([
    getPartnerDuplaSummaryForUser(user.id),
    db
      .select({
        teamId: schema.teams.id,
        name: schema.teams.name,
        slug: schema.teams.slug,
        location: schema.teams.location,
        role: schema.teamMemberships.role,
      })
      .from(schema.teamMemberships)
      .innerJoin(schema.teams, eq(schema.teamMemberships.teamId, schema.teams.id))
      .where(and(eq(schema.teamMemberships.userId, user.id), eq(schema.teamMemberships.status, "active"))),
    getBlockedUserIds(user.id),
  ]);

  const ctTeams = memberships.filter((m) => m.slug.startsWith("ct-"));
  const cts: CtSpaceDto[] = [];

  for (const ct of ctTeams) {
    const [invRow, memberRows, postRows] = await Promise.all([
      db
        .select({ inviteCode: schema.teamInvitations.inviteCode })
        .from(schema.teamInvitations)
        .where(and(eq(schema.teamInvitations.teamId, ct.teamId), eq(schema.teamInvitations.status, "active")))
        .limit(1),
      db
        .select({ userId: schema.teamMemberships.userId })
        .from(schema.teamMemberships)
        .where(and(eq(schema.teamMemberships.teamId, ct.teamId), eq(schema.teamMemberships.status, "active"))),
      db
        .select({
          id: schema.posts.id,
          userId: schema.posts.userId,
          authorName: schema.users.name,
          postType: schema.posts.postType,
          contentText: schema.posts.contentText,
          createdAt: schema.posts.createdAt,
        })
        .from(schema.posts)
        .innerJoin(schema.users, eq(schema.posts.userId, schema.users.id))
        .where(eq(schema.posts.teamId, ct.teamId))
        .orderBy(desc(schema.posts.createdAt))
        .limit(40),
    ]);

    const visiblePosts = postRows.filter((p) => !blocked.has(p.userId));
    const postIds = visiblePosts.map((p) => p.id);
    const reactionRows =
      postIds.length > 0
        ? await db
            .select({
              postId: schema.reactions.postId,
              userId: schema.reactions.userId,
              reactionType: schema.reactions.reactionType,
            })
            .from(schema.reactions)
            .where(inArray(schema.reactions.postId, postIds))
        : [];

    const posts: CtMuralPostDto[] = visiblePosts.map((p) => {
      const counts: Record<CourtReactionCode, number> = { bora: 0, voou: 0, tamo_junto: 0 };
      let myReaction: CourtReactionCode | null = null;
      for (const r of reactionRows) {
        if (r.postId !== p.id || !isCourtReaction(r.reactionType)) continue;
        counts[r.reactionType] += 1;
        if (r.userId === user.id) myReaction = r.reactionType;
      }
      const { title, body } = parseCtPostContent(p.contentText);
      return {
        id: p.id,
        ctId: ct.teamId,
        authorId: p.userId,
        authorName: p.authorName,
        kind: isCtPostKind(p.postType) ? p.postType : "ct_notice",
        title,
        body,
        createdAt: p.createdAt.toISOString(),
        reactions: counts,
        myReaction,
      };
    });

    cts.push({
      id: ct.teamId,
      name: ct.name,
      location: ct.location,
      inviteCode: invRow[0]?.inviteCode ?? null,
      isCoach: COACH_ROLES.has(ct.role),
      membersCount: memberRows.length,
      posts,
    });
  }

  return { currentUserId: user.id, dupla, cts };
}
