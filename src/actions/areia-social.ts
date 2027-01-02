"use server";

import { randomBytes } from "node:crypto";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { loadSocialFeedAndRankingForUser } from "./areia-social-feed-helper";
import type { SocialTurmaSnapshot } from "./areia-social-types";

export type {
  SocialGroupDto,
  SocialCommentDto,
  SocialFeedPostDto,
  GroupChatMessageDto,
  WeeklyRankingEntryDto,
  ShareableSessionDto,
  SocialTurmaSnapshot,
} from "./areia-social-types";

function sanitizeMediaUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith("https://") && trimmed.length <= 2000) return trimmed;
  if (trimmed.startsWith("data:image/jpeg;base64,") && trimmed.length <= 360_000) return trimmed;
  if (trimmed.startsWith("data:image/webp;base64,") && trimmed.length <= 360_000) return trimmed;
  return null;
}

export async function createFriendsGroup(input: { name: string; description?: string }) {
  const user = await getOrCreateDemoUser();
  const cleanName = input.name.trim();
  if (cleanName.length < 2) return { ok: false as const, error: "Informe o nome do grupo." };
  const inviteCode = `GRUPO-${randomBytes(3).toString("hex").toUpperCase()}`;
  const [team] = await db
    .insert(schema.teams)
    .values({
      name: cleanName,
      slug: `grupo-${randomBytes(4).toString("hex")}`,
      description: input.description?.trim() || "Grupo fechado de amigos no Selye",
      ownerId: user.id,
      privacy: "invite_only",
    })
    .returning();
  await db
    .insert(schema.teamMemberships)
    .values({ teamId: team.id, userId: user.id, role: "owner", status: "active" });
  await db
    .insert(schema.teamInvitations)
    .values({ teamId: team.id, inviterId: user.id, inviteCode, inviteType: "link", status: "active" });
  revalidatePath("/turma");
  return { ok: true as const, teamId: team.id, inviteCode };
}

export async function publishTurmaSocialPost(input: {
  teamId?: string | null;
  text: string;
  sessionId?: string | null;
  mediaDataUrl?: string | null;
  postType?: "activity_checkin" | "social_post";
}) {
  const user = await getOrCreateDemoUser();
  const text = input.text.trim();
  const safeMedia = sanitizeMediaUrl(input.mediaDataUrl);
  if (!text && !safeMedia && !input.sessionId) {
    return { ok: false as const, error: "Escreva algo, anexe um treino ou adicione uma foto." };
  }
  if (input.teamId) {
    const [member] = await db
      .select({ id: schema.teamMemberships.id })
      .from(schema.teamMemberships)
      .where(
        and(
          eq(schema.teamMemberships.teamId, input.teamId),
          eq(schema.teamMemberships.userId, user.id),
          eq(schema.teamMemberships.status, "active")
        )
      )
      .limit(1);
    if (!member) return { ok: false as const, error: "Você não faz parte desse grupo." };
  }
  const resolvedType = input.postType ?? (input.sessionId ? "activity_checkin" : "social_post");
  const [post] = await db
    .insert(schema.posts)
    .values({
      userId: user.id,
      teamId: input.teamId || null,
      sessionId: input.sessionId || null,
      postType: resolvedType,
      contentText: text,
      mediaUrls: safeMedia ? [safeMedia] : [],
      visibility: input.teamId ? "team_only" : "followers",
    })
    .returning();
  revalidatePath("/turma");
  revalidatePath("/perfil");
  return { ok: true as const, postId: post.id };
}

export async function addTurmaComment(input: { postId: string; text: string }) {
  const user = await getOrCreateDemoUser();
  const clean = input.text.trim();
  if (!clean) return { ok: false as const, error: "Escreva uma resposta." };
  const [comment] = await db
    .insert(schema.comments)
    .values({
      postId: input.postId,
      userId: user.id,
      contentText: clean.slice(0, 500),
    })
    .returning();
  const total = await db
    .select({ id: schema.comments.id })
    .from(schema.comments)
    .where(eq(schema.comments.postId, input.postId));
  await db
    .update(schema.posts)
    .set({ commentsCount: total.length, updatedAt: new Date() })
    .where(eq(schema.posts.id, input.postId));
  revalidatePath("/turma");
  revalidatePath("/perfil");
  return { ok: true as const, commentId: comment.id };
}

export async function sendGroupChatMessage(input: { teamId: string; text: string }) {
  const user = await getOrCreateDemoUser();
  const clean = input.text.trim();
  if (!clean) return { ok: false as const, error: "Digite uma mensagem." };
  const [member] = await db
    .select({ id: schema.teamMemberships.id })
    .from(schema.teamMemberships)
    .where(
      and(
        eq(schema.teamMemberships.teamId, input.teamId),
        eq(schema.teamMemberships.userId, user.id),
        eq(schema.teamMemberships.status, "active")
      )
    )
    .limit(1);
  if (!member) return { ok: false as const, error: "Você não faz parte dessa conversa." };
  await db.insert(schema.posts).values({
    userId: user.id,
    teamId: input.teamId,
    postType: "group_chat",
    contentText: clean.slice(0, 600),
    visibility: "team_only",
  });
  revalidatePath("/turma");
  return { ok: true as const };
}

export async function getSocialFeedAndRankingSnapshot(): Promise<SocialTurmaSnapshot> {
  await connection();
  const user = await getOrCreateDemoUser();
  return loadSocialFeedAndRankingForUser({ id: user.id, name: user.name });
}
