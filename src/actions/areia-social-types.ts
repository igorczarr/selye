export interface SocialGroupDto {
  id: string;
  name: string;
  kind: "ct" | "grupo" | "dupla";
  location: string | null;
  inviteCode: string | null;
  isCoach: boolean;
  membersCount: number;
  pinnedNotice: string | null;
}

export interface SocialCommentDto {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface SocialFeedPostDto {
  id: string;
  teamId: string | null;
  teamName: string | null;
  authorId: string;
  authorName: string;
  authorUsername: string | null;
  isFromFollowed: boolean;
  isOwnPost: boolean;
  postType: "activity_checkin" | "social_post" | "ct_workout" | "ct_notice" | "ct_challenge";
  text: string;
  mediaUrl: string | null;
  activityTitle: string | null;
  activityDurationMin: number | null;
  createdAt: string;
  reactions: Record<"bora" | "voou" | "tamo_junto", number>;
  myReaction: "bora" | "voou" | "tamo_junto" | null;
  comments: SocialCommentDto[];
}

export interface GroupChatMessageDto {
  id: string;
  teamId: string;
  authorId: string;
  authorName: string;
  postType: "group_chat" | "ct_workout" | "ct_notice" | "ct_challenge" | "activity_checkin" | "social_post";
  text: string;
  mediaUrl: string | null;
  activityTitle: string | null;
  reactions: Record<"bora" | "voou" | "tamo_junto", number>;
  myReaction: "bora" | "voou" | "tamo_junto" | null;
  replies: SocialCommentDto[];
  createdAt: string;
}

export interface WeeklyRankingEntryDto {
  userId: string;
  name: string;
  activeDaysThisWeek: number;
  sessionsThisWeek: number;
  minutesThisWeek: number;
  trainedToday: boolean;
  weeklyStreak: number;
}

export interface ShareableSessionDto {
  id: string;
  title: string;
  durationMinutes: number;
  dateStr: string;
}

export interface SocialTurmaSnapshot {
  currentUserId: string;
  currentUserName: string;
  groups: SocialGroupDto[];
  feedPosts: SocialFeedPostDto[];
  chatByTeamId: Record<string, GroupChatMessageDto[]>;
  weeklyRanking: WeeklyRankingEntryDto[];
  recentSessions: ShareableSessionDto[];
}
