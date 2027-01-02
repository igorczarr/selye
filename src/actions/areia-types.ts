import type { AnnualConsistencySummary } from "@/core/areia/activity-consistency";
import type { DailyTaskItem } from "@/core/areia/daily-tasks";
import type { SelyeVitalitySnapshot } from "@/core/areia/health-vitality";
import type {
  AreiaWeekDayPlan,
  ChampionshipRoadmap,
  TodaySandPrescription,
} from "@/core/areia/championship-planner";
import type { JumpEvolutionSummary } from "@/core/areia/jump-calculator";
import type {
  AreiaCheckinPayload,
  AthleteLevelCode,
  ChampionshipPriority,
  MatchParticipantRef,
  PlanFocusCode,
  SandSportCode,
  SessionDurationOption,
} from "@/core/areia/types";
import type { DuplaSummaryDto } from "./areia-dupla";
import type { FriendAthleteDto } from "./areia-friends";

export interface RoutineExerciseSummary {
  id: string;
  namePt: string;
  targetSets: number | null;
  targetReps: string | null;
  restSeconds: number | null;
  notes: string | null;
}

export interface RoutineQuickOption {
  id: string;
  title: string;
  modalityCode: string;
  dayOfWeek: number | null;
  exerciseCount: number;
  primaryTemplateId: string | null;
  exercises: RoutineExerciseSummary[];
}

export interface AreiaChampionshipDto {
  id: string;
  eventTitle: string;
  targetDate: string;
  priority: ChampionshipPriority;
  sandSport: SandSportCode;
  sandSports: SandSportCode[];
  ctDays: number[];
  physicalDays: number[];
  athleteLevel: AthleteLevelCode;
  focus: PlanFocusCode;
  sessionDurationMin: SessionDurationOption;
  targetJumpCm: number | null;
  customNotes: string | null;
  dayRoutineMap: Record<string, string>;
  dayCustomLabels: Record<string, string>;
}

export interface AreiaHomeAndPlanSnapshot {
  userName: string;
  onboardingCompleted: boolean;
  todayStr: string;
  todayJsDay: number;
  sandSport: SandSportCode;
  sandSports: SandSportCode[];
  championship: AreiaChampionshipDto | null;
  roadmap: ChampionshipRoadmap;
  weekSchedule: AreiaWeekDayPlan[];
  todayPrescription: TodaySandPrescription;
  todayDailyTasks: DailyTaskItem[];
  habitTrackerEnabled: boolean;
  showDailyHabitsOnHome: boolean;
  vitality: SelyeVitalitySnapshot;
  todayLinkedRoutineId: string | null;
  todayCompletedExerciseKeys: string[];
  todayCheckin: AreiaCheckinPayload | null;
  trainedToday: boolean;
  dupla: DuplaSummaryDto;
  consistency: AnnualConsistencySummary;
  userRoutines: RoutineQuickOption[];
}

export interface JumpEntryDto {
  id: string;
  heightCm: number;
  flightTimeMs: number | null;
  surface: "areia" | "quadra";
  measuredAt: string;
}

export interface MatchEntryDto {
  id: string;
  mode: "match" | "baba";
  dateStr: string;
  partnerName: string | null;
  partnerUsername: string | null;
  opponents: MatchParticipantRef[];
  outcome: "win" | "loss" | "rachao";
  scoreText: string | null;
  gamesPlayedCount: number | null;
  locationName: string | null;
  durationMinutes: number;
  rpe: number;
}

export interface PrivatePainHistoryItem {
  dateStr: string;
  regionsPt: string[];
  impactPt: string;
  note?: string;
}

export interface AreiaEuSnapshot {
  userName: string;
  userUsername: string | null;
  bio: string | null;
  sandSport: SandSportCode;
  sandSports: SandSportCode[];
  habitTrackerEnabled: boolean;
  vitality: SelyeVitalitySnapshot;
  weeklyStreak: number;
  consistency: AnnualConsistencySummary;
  championshipTitle: string | null;
  daysUntilChampionship: number | null;
  weeklyLoadLabel: "Semana tranquila" | "Semana na medida" | "Semana puxada";
  duplaNotificationsEnabled: boolean;
  jumps: JumpEntryDto[];
  jumpSummary: JumpEvolutionSummary;
  matches: MatchEntryDto[];
  friends: FriendAthleteDto[];
  privatePainHistory: PrivatePainHistoryItem[];
}
