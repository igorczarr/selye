import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getLocalTodayDateStr } from "@/lib/date";
import { getIsoWeekStart } from "@/core/consistency/streak-calculator";
import type { CourtReactionCode } from "@/core/areia/types";
import type {
  GroupChatMessageDto,
  ShareableSessionDto,
  SocialCommentDto,
  SocialFeedPostDto,
  SocialGroupDto,
  SocialTurmaSnapshot,
  WeeklyRankingEntryDto,
} from "./areia-social-types";

const COACH_ROLES = new Set(["owner", "head_coach", "coach"]);

function isCourtReaction(raw: string): raw is CourtReactionCode {
  return raw === "bora" || raw === "voou" || raw === "tamo_junto";
}

function resolveGroupKind(slug: string): "ct" | "grupo" | "dupla" {
  if (slug.startsWith("ct-")) return "ct";
  if (slug.startsWith("dupla-")) return "dupla";
  return "grupo";
}

export async function loadSocialFeedAndRankingForUser(user: {
  id: string;
  name: string;
}): Promise<SocialTurmaSnapshot> {
  const todayStr = getLocalTodayDateStr();
  const weekStart = getIsoWeekStart(todayStr);

  const [memberships, blockedRows, followRows, mySessionsRows] = await Promise.all([
    db.select({
      teamId: schema.teams.id,
      name: schema.teams.name,
      slug: schema.teams.slug,
      location: schema.teams.location,
      role: schema.teamMemberships.role,
    }).from(schema.teamMemberships)
      .innerJoin(schema.teams, eq(schema.teamMemberships.teamId, schema.teams.id))
      .where(and(eq(schema.teamMemberships.userId, user.id), eq(schema.teamMemberships.status, "active"))),
    db.select({ blocker: schema.userBlocks.blockerUserId, blocked: schema.userBlocks.blockedUserId })
      .from(schema.userBlocks)
      .where(or(eq(schema.userBlocks.blockerUserId, user.id), eq(schema.userBlocks.blockedUserId, user.id))),
    db.select({ followingId: schema.follows.followingId })
      .from(schema.follows)
      .where(and(eq(schema.follows.followerId, user.id), eq(schema.follows.status, "accepted"))),
    db.select({
      id: schema.workoutSessions.id,
      title: schema.workoutSessions.title,
      startedAt: schema.workoutSessions.startedAt,
      finishedAt: schema.workoutSessions.finishedAt,
    }).from(schema.workoutSessions)
      .where(and(eq(schema.workoutSessions.userId, user.id), eq(schema.workoutSessions.status, "completed")))
      .orderBy(desc(schema.workoutSessions.finishedAt)).limit(8),
  ]);

  const blocked = new Set<string>();
  for (const r of blockedRows) {
    if (r.blocker !== user.id) blocked.add(r.blocker);
    if (r.blocked !== user.id) blocked.add(r.blocked);
  }

  const followedIds = followRows.map((f) => f.followingId).filter((id) => id !== user.id && !blocked.has(id));
  const followedSet = new Set(followedIds);
  const teamIds = memberships.map((m) => m.teamId);
  const teamNameById = Object.fromEntries(memberships.map((m) => [m.teamId, m.name]));

  const postFilters = [eq(schema.posts.userId, user.id)];
  if (teamIds.length > 0) postFilters.push(inArray(schema.posts.teamId, teamIds));
  if (followedIds.length > 0) {
    postFilters.push(
      and(inArray(schema.posts.userId, followedIds), inArray(schema.posts.visibility, ["followers", "public"]))!
    );
  }

  const [invRows, allMemberRows, rawPosts] = await Promise.all([
    teamIds.length > 0
      ? db.select({ teamId: schema.teamInvitations.teamId, inviteCode: schema.teamInvitations.inviteCode })
          .from(schema.teamInvitations)
          .where(and(inArray(schema.teamInvitations.teamId, teamIds), eq(schema.teamInvitations.status, "active")))
      : Promise.resolve([]),
    teamIds.length > 0
      ? db.select({ teamId: schema.teamMemberships.teamId, userId: schema.teamMemberships.userId, name: schema.users.name })
          .from(schema.teamMemberships)
          .innerJoin(schema.users, eq(schema.teamMemberships.userId, schema.users.id))
          .where(and(inArray(schema.teamMemberships.teamId, teamIds), eq(schema.teamMemberships.status, "active")))
      : Promise.resolve([]),
    db.select({
      id: schema.posts.id,
      teamId: schema.posts.teamId,
      userId: schema.posts.userId,
      sessionId: schema.posts.sessionId,
      authorName: schema.users.name,
      authorUsername: schema.users.username,
      postType: schema.posts.postType,
      contentText: schema.posts.contentText,
      mediaUrls: schema.posts.mediaUrls,
      createdAt: schema.posts.createdAt,
    }).from(schema.posts)
      .innerJoin(schema.users, eq(schema.posts.userId, schema.users.id))
      .where(or(...postFilters))
      .orderBy(desc(schema.posts.createdAt)).limit(140),
  ]);

  const visiblePosts = rawPosts.filter((p) => !blocked.has(p.userId) && p.postType !== "partner_ping");
  const visibleIds = visiblePosts.map((p) => p.id);
  const feedRaw = visiblePosts.filter((p) => p.postType !== "group_chat").slice(0, 50);
  const linkedSessionIds = visiblePosts.map((p) => p.sessionId).filter((v): v is string => Boolean(v));

  const [reactionRows, commentRows, linkedSessions] = await Promise.all([
    visibleIds.length > 0
      ? db.select({ postId: schema.reactions.postId, userId: schema.reactions.userId, reactionType: schema.reactions.reactionType })
          .from(schema.reactions).where(inArray(schema.reactions.postId, visibleIds))
      : Promise.resolve([]),
    visibleIds.length > 0
      ? db.select({
          id: schema.comments.id, postId: schema.comments.postId, userId: schema.comments.userId,
          authorName: schema.users.name, contentText: schema.comments.contentText, createdAt: schema.comments.createdAt,
        }).from(schema.comments)
          .innerJoin(schema.users, eq(schema.comments.userId, schema.users.id))
          .where(inArray(schema.comments.postId, visibleIds))
          .orderBy(asc(schema.comments.createdAt))
      : Promise.resolve([]),
    linkedSessionIds.length > 0
      ? db.select({
          id: schema.workoutSessions.id, title: schema.workoutSessions.title,
          startedAt: schema.workoutSessions.startedAt, finishedAt: schema.workoutSessions.finishedAt,
        }).from(schema.workoutSessions).where(inArray(schema.workoutSessions.id, linkedSessionIds))
      : Promise.resolve([]),
  ]);

  const sessionMap = new Map(linkedSessions.map((s) => [s.id, s]));
  const buildMetaForPost = (postId: string) => {
    const counts: Record<CourtReactionCode, number> = { bora: 0, voou: 0, tamo_junto: 0 };
    let myReaction: CourtReactionCode | null = null;
    for (const r of reactionRows) {
      if (r.postId !== postId || !isCourtReaction(r.reactionType)) continue;
      counts[r.reactionType] += 1;
      if (r.userId === user.id) myReaction = r.reactionType;
    }
    const comments: SocialCommentDto[] = commentRows
      .filter((c) => c.postId === postId && !blocked.has(c.userId))
      .map((c) => ({ id: c.id, authorId: c.userId, authorName: c.authorName, text: c.contentText, createdAt: c.createdAt.toISOString() }));
    return { counts, myReaction, comments };
  };

  const feedPosts: SocialFeedPostDto[] = feedRaw.map((p) => {
    const { counts, myReaction, comments } = buildMetaForPost(p.id);
    const sess = p.sessionId ? sessionMap.get(p.sessionId) : undefined;
    const durMin = sess
      ? Math.max(5, Math.round(((sess.finishedAt?.getTime() ?? sess.startedAt.getTime()) - sess.startedAt.getTime()) / 60_000))
      : null;
    const pt = p.postType === "ct_workout" || p.postType === "ct_notice" || p.postType === "ct_challenge" || p.postType === "activity_checkin"
      ? p.postType : "social_post";
    return {
      id: p.id, teamId: p.teamId, teamName: p.teamId ? (teamNameById[p.teamId] ?? null) : null,
      authorId: p.userId, authorName: p.authorName, authorUsername: p.authorUsername ?? null,
      isFromFollowed: followedSet.has(p.userId), isOwnPost: p.userId === user.id,
      postType: pt, text: p.contentText ?? "", mediaUrl: p.mediaUrls?.[0] ?? null,
      activityTitle: sess?.title ?? null, activityDurationMin: durMin,
      createdAt: p.createdAt.toISOString(), reactions: counts, myReaction, comments,
    };
  });

  const chatByTeamId: Record<string, GroupChatMessageDto[]> = {};
  for (const tid of teamIds) {
    chatByTeamId[tid] = visiblePosts.filter((p) => p.teamId === tid).slice(0, 50).reverse().map((p) => {
      const { counts, myReaction, comments } = buildMetaForPost(p.id);
      const sess = p.sessionId ? sessionMap.get(p.sessionId) : undefined;
      const pt = p.postType === "ct_workout" || p.postType === "ct_notice" || p.postType === "ct_challenge" || p.postType === "activity_checkin" || p.postType === "social_post"
        ? p.postType : "group_chat";
      return {
        id: p.id, teamId: tid, authorId: p.userId, authorName: p.authorName, postType: pt,
        text: p.contentText ?? "", mediaUrl: p.mediaUrls?.[0] ?? null, activityTitle: sess?.title ?? null,
        reactions: counts, myReaction, replies: comments, createdAt: p.createdAt.toISOString(),
      };
    });
  }

  const groups: SocialGroupDto[] = memberships.map((m) => {
    const notice = visiblePosts.find((p) => p.teamId === m.teamId && p.postType === "ct_notice");
    return {
      id: m.teamId, name: m.name, kind: resolveGroupKind(m.slug), location: m.location,
      inviteCode: invRows.find((i) => i.teamId === m.teamId)?.inviteCode ?? null,
      isCoach: COACH_ROLES.has(m.role),
      membersCount: allMemberRows.filter((r) => r.teamId === m.teamId).length,
      pinnedNotice: notice?.contentText?.split("\n")[0] ?? null,
    };
  });

  const participantMap = new Map<string, string>([[user.id, user.name]]);
  for (const m of allMemberRows) {
    if (!blocked.has(m.userId)) participantMap.set(m.userId, m.name);
  }
  const participantIds = Array.from(participantMap.keys());
  const [actRows, streakRows] = await Promise.all([
    db.select({ userId: schema.activityEvents.userId, localDate: schema.activityEvents.localDate, durationMinutes: schema.activityEvents.durationMinutes })
      .from(schema.activityEvents)
      .where(and(inArray(schema.activityEvents.userId, participantIds), eq(schema.activityEvents.countsForStreak, true))),
    db.select({ userId: schema.streaks.userId, currentWeeklyStreak: schema.streaks.currentWeeklyStreak })
      .from(schema.streaks).where(inArray(schema.streaks.userId, participantIds)),
  ]);

  const weeklyRanking: WeeklyRankingEntryDto[] = participantIds.map((uid) => {
    const thisWeek = actRows.filter((a) => a.userId === uid && String(a.localDate).slice(0, 10) >= weekStart);
    const activeDays = new Set(thisWeek.map((a) => String(a.localDate).slice(0, 10)));
    return {
      userId: uid, name: participantMap.get(uid) ?? "Atleta",
      activeDaysThisWeek: activeDays.size, sessionsThisWeek: thisWeek.length,
      minutesThisWeek: thisWeek.reduce((sum, a) => sum + (a.durationMinutes || 0), 0),
      trainedToday: activeDays.has(todayStr),
      weeklyStreak: streakRows.find((s) => s.userId === uid)?.currentWeeklyStreak ?? 0,
    };
  }).sort((a, b) => b.activeDaysThisWeek - a.activeDaysThisWeek || b.sessionsThisWeek - a.sessionsThisWeek || b.minutesThisWeek - a.minutesThisWeek);

  const recentSessions: ShareableSessionDto[] = mySessionsRows.map((s) => ({
    id: s.id, title: s.title,
    durationMinutes: Math.max(5, Math.round(((s.finishedAt?.getTime() ?? s.startedAt.getTime()) - s.startedAt.getTime()) / 60_000)),
    dateStr: getLocalTodayDateStr(new Date(s.finishedAt ?? s.startedAt)),
  }));

  return { currentUserId: user.id, currentUserName: user.name, groups, feedPosts, chatByTeamId, weeklyRanking, recentSessions };
}
