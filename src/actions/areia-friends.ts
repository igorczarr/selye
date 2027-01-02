"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, ne, or } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { isWebPushConfigured, sendPushToUser } from "@/lib/web-push";

export interface FriendAthleteDto {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  weeklyStreak: number;
  isFollowing: boolean;
}

export interface FriendsNetworkSnapshot {
  currentUserId: string;
  friends: FriendAthleteDto[];
  discover: FriendAthleteDto[];
}

export async function getFriendsNetworkSnapshot(
  query?: string
): Promise<FriendsNetworkSnapshot> {
  const user = await getOrCreateDemoUser();

  const [blockedRows, followingRows, membershipRows, allUsers, allStreaks] =
    await Promise.all([
      db
        .select({
          blocker: schema.userBlocks.blockerUserId,
          blocked: schema.userBlocks.blockedUserId,
        })
        .from(schema.userBlocks)
        .where(
          or(
            eq(schema.userBlocks.blockerUserId, user.id),
            eq(schema.userBlocks.blockedUserId, user.id)
          )
        ),
      db
        .select({ followingId: schema.follows.followingId })
        .from(schema.follows)
        .where(
          and(
            eq(schema.follows.followerId, user.id),
            eq(schema.follows.status, "accepted")
          )
        ),
      db
        .select({ teamId: schema.teamMemberships.teamId })
        .from(schema.teamMemberships)
        .where(
          and(
            eq(schema.teamMemberships.userId, user.id),
            eq(schema.teamMemberships.status, "active")
          )
        ),
      db
        .select({
          id: schema.users.id,
          name: schema.users.name,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
        })
        .from(schema.users)
        .where(ne(schema.users.id, user.id))
        .orderBy(desc(schema.users.createdAt))
        .limit(80),
      db
        .select({
          userId: schema.streaks.userId,
          currentWeeklyStreak: schema.streaks.currentWeeklyStreak,
        })
        .from(schema.streaks),
    ]);

  const blocked = new Set<string>();
  for (const r of blockedRows) {
    if (r.blocker !== user.id) blocked.add(r.blocker);
    if (r.blocked !== user.id) blocked.add(r.blocked);
  }
  const followingIds = new Set(followingRows.map((r) => r.followingId));
  const streakMap = new Map(allStreaks.map((s) => [s.userId, s.currentWeeklyStreak]));

  const teammateIds = new Set<string>();
  if (membershipRows.length > 0) {
    const allMates = await db
      .select({
        teamId: schema.teamMemberships.teamId,
        userId: schema.teamMemberships.userId,
      })
      .from(schema.teamMemberships)
      .where(eq(schema.teamMemberships.status, "active"));
    const myTeamIds = new Set(membershipRows.map((m) => m.teamId));
    for (const mate of allMates) {
      if (myTeamIds.has(mate.teamId) && mate.userId !== user.id) {
        teammateIds.add(mate.userId);
      }
    }
  }

  const normalizedQuery = query?.trim().toLowerCase() ?? "";
  const candidates: FriendAthleteDto[] = allUsers
    .filter((u) => !blocked.has(u.id))
    .map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      avatarUrl: u.avatarUrl,
      weeklyStreak: streakMap.get(u.id) ?? 0,
      isFollowing: followingIds.has(u.id),
    }));

  const matchesQuery = (a: FriendAthleteDto) =>
    !normalizedQuery ||
    a.name.toLowerCase().includes(normalizedQuery) ||
    a.username.toLowerCase().includes(normalizedQuery);

  const friends = candidates
    .filter((u) => u.isFollowing || teammateIds.has(u.id))
    .filter(matchesQuery);
  const friendIds = new Set(friends.map((f) => f.id));
  const discover = candidates
    .filter((u) => !friendIds.has(u.id))
    .filter(matchesQuery);

  return {
    currentUserId: user.id,
    friends,
    discover,
  };
}

export async function toggleFollowAthlete(targetUserId: string) {
  const user = await getOrCreateDemoUser();
  if (!targetUserId || targetUserId === user.id) {
    return { ok: false as const, isFollowing: false };
  }

  const [existing] = await db
    .select({ id: schema.follows.id })
    .from(schema.follows)
    .where(
      and(
        eq(schema.follows.followerId, user.id),
        eq(schema.follows.followingId, targetUserId)
      )
    )
    .limit(1);

  if (existing) {
    await db.delete(schema.follows).where(eq(schema.follows.id, existing.id));
    revalidatePath("/turma");
    revalidatePath("/perfil");
    return { ok: true as const, isFollowing: false };
  }

  await db.insert(schema.follows).values({
    followerId: user.id,
    followingId: targetUserId,
    status: "accepted",
  });

  const firstName = user.name.trim().split(/\s+/)[0] || "Um atleta";
  await db.insert(schema.notifications).values({
    userId: targetUserId,
    category: "social",
    title: `${firstName} começou a te seguir`,
    body: "Agora vocês podem marcar jogos juntos e trocar toques de treino!",
    actionUrl: `/atleta/${encodeURIComponent(user.username)}`,
    isRead: false,
  });

  if (isWebPushConfigured()) {
    await sendPushToUser(
      targetUserId,
      {
        title: `${firstName} começou a te seguir`,
        body: "Agora vocês podem marcar jogos juntos no Selye!",
        url: "/turma",
        tag: `selye-follow-${user.id}`,
      },
      { bypassQuietHours: false }
    ).catch((err: unknown) => {
      return err instanceof Error ? err.message : "push_skipped";
    });
  }

  revalidatePath("/turma");
  revalidatePath("/perfil");
  return { ok: true as const, isFollowing: true };
}
