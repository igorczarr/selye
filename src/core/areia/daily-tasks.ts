import type { ChampionshipPhaseCode } from "./types";

export interface DailyTaskItem {
  id: string;
  titlePt: string;
  subtitlePt: string;
  category: "checkin" | "treino" | "quadra" | "recuperacao";
  autoCompleted?: boolean;
}

export function buildTodayDailyTasks(input: {
  todayTitle: string;
  durationMinutes: number;
  isCtDay: boolean;
  phaseLabelPt: string;
  phaseCode: ChampionshipPhaseCode;
  hasCheckinToday: boolean;
  trainedToday: boolean;
  adjustedByPain: boolean;
}): DailyTaskItem[] {
  const middleTask: DailyTaskItem = input.isCtDay
    ? {
        id: "task_ct",
        titlePt: "Treino na quadra / CT",
        subtitlePt: `Foco da fase: ${input.phaseLabelPt}`,
        category: "quadra",
      }
    : input.adjustedByPain
      ? {
          id: "task_mob",
          titlePt: "Soltura e mobilidade leve",
          subtitlePt: "10 min respeitando a região sensível",
          category: "recuperacao",
        }
      : {
          id: "task_prep",
          titlePt: "Ativação pré-quadra e mobilidade",
          subtitlePt: "10 min de ombro, quadril e tornozelo",
          category: "quadra",
        };

  return [
    {
      id: "task_checkin",
      titlePt: "Fazer check-in do dia",
      subtitlePt: "Pronto pro game? Leva 10 segundos",
      category: "checkin",
      autoCompleted: input.hasCheckinToday,
    },
    {
      id: "task_workout",
      titlePt: `Treino de hoje: ${input.todayTitle}`,
      subtitlePt: `${input.durationMinutes} min · ${input.phaseLabelPt}`,
      category: "treino",
      autoCompleted: input.trainedToday,
    },
    middleTask,
    {
      id: "task_recovery",
      titlePt: "Hidratação e sono (22h–7h)",
      subtitlePt: "Recuperação para chegar inteiro amanhã",
      category: "recuperacao",
    },
  ];
}
