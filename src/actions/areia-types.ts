import type {
  AreiaWeekDayPlan,
  ChampionshipRoadmap,
  TodaySandPrescription,
} from "@/core/areia/championship-planner";
import type { JumpEvolutionSummary } from "@/core/areia/jump-calculator";
import type {
  AreiaCheckinPayload,
  ChampionshipPriority,
  SandSportCode,
} from "@/core/areia/types";
import type { DuplaSummaryDto } from "./areia-dupla";

export interface AreiaChampionshipDto {
  id: string;
  eventTitle: string;
  targetDate: string;
  priority: ChampionshipPriority;
  sandSport: SandSportCode;
  ctDays: number[];
  physicalDays: number[];
}

export interface AreiaHomeAndPlanSnapshot {
  userName: string;
  onboardingCompleted: boolean;
  todayStr: string;
  todayJsDay: number;
  sandSport: SandSportCode;
  championship: AreiaChampionshipDto | null;
  roadmap: ChampionshipRoadmap;
  weekSchedule: AreiaWeekDayPlan[];
  todayPrescription: TodaySandPrescription;
  todayCheckin: AreiaCheckinPayload | null;
  trainedToday: boolean;
  dupla: DuplaSummaryDto;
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
  dateStr: string;
  partnerName: string | null;
  outcome: "win" | "loss" | "rachao";
  scoreText: string | null;
  durationMinutes: number;
  rpe: number;
}

export interface PrivatePainHistoryItem {
  dateStr: string;
  regionsPt: string[];
  impactPt: string;
}

export interface AreiaEuSnapshot {
  userName: string;
  sandSport: SandSportCode;
  weeklyStreak: number;
  championshipTitle: string | null;
  daysUntilChampionship: number | null;
  weeklyLoadLabel: "Semana tranquila" | "Semana na medida" | "Semana puxada";
  duplaNotificationsEnabled: boolean;
  jumps: JumpEntryDto[];
  jumpSummary: JumpEvolutionSummary;
  matches: MatchEntryDto[];
  privatePainHistory: PrivatePainHistoryItem[];
}
