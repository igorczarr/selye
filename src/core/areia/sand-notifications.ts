import { isWithinQuietHours } from "../notifications/push-policy";

export interface AreiaPushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
  moment: "marco" | "dupla" | "antes_treino" | "depois_jogo" | "aviso_ct";
}

export interface DailyAutoNotificationContext {
  localHour: number;
  alreadySentAutoToday: boolean;
  daysUntilChampionship: number | null;
  hasSessionToday: boolean;
  athleteTrainedToday: boolean;
  partnerTrainedToday: boolean;
  partnerFirstName: string | null;
  duplaNotificationsEnabled: boolean;
  isCtOrMatchDayEvening: boolean;
  matchLoggedToday: boolean;
}

/**
 * Regra Selye Areia: no máximo 1 notificação automática por dia,
 * silêncio das 22h às 7h e zero menção a dor na tela bloqueada.
 */
export function selectDailyAutoNotification(
  ctx: DailyAutoNotificationContext
): AreiaPushPayload | null {
  if (ctx.alreadySentAutoToday) return null;
  if (isWithinQuietHours(ctx.localHour, 22, 7)) return null;

  if (ctx.daysUntilChampionship === 14) {
    return {
      title: "Selye",
      body: "Faltam 14 dias. Começa a afinar.",
      url: "/plano",
      tag: "selye-marco-14",
      moment: "marco",
    };
  }
  if (ctx.daysUntilChampionship === 7) {
    return {
      title: "Selye",
      body: "Faltam 7 dias. Menos volume, mesma intensidade.",
      url: "/plano",
      tag: "selye-marco-7",
      moment: "marco",
    };
  }
  if (ctx.daysUntilChampionship === 2) {
    return {
      title: "Selye",
      body: "Faltam 2 dias. Ativação leve e descanso.",
      url: "/plano",
      tag: "selye-marco-2",
      moment: "marco",
    };
  }

  if (
    ctx.duplaNotificationsEnabled &&
    ctx.partnerTrainedToday &&
    !ctx.athleteTrainedToday &&
    ctx.partnerFirstName
  ) {
    const cleanName = ctx.partnerFirstName.trim().split(/\s+/)[0] || "Sua dupla";
    return {
      title: "Selye",
      body: `${cleanName} fez o treino. Falta o seu.`,
      url: "/",
      tag: "selye-dupla",
      moment: "dupla",
    };
  }

  if (ctx.isCtOrMatchDayEvening && !ctx.matchLoggedToday) {
    return {
      title: "Selye",
      body: "Como foi? Registra em 20 segundos.",
      url: "/perfil?aba=jogos&novo=1",
      tag: "selye-depois-jogo",
      moment: "depois_jogo",
    };
  }

  if (ctx.hasSessionToday && !ctx.athleteTrainedToday) {
    return {
      title: "Selye",
      body: "15 min de ombro antes da quadra?",
      url: "/",
      tag: "selye-antes-treino",
      moment: "antes_treino",
    };
  }

  return null;
}

export function buildCtNoticeNotification(
  ctName: string,
  noticeTitle: string
): AreiaPushPayload {
  const safeCt = ctName.trim() || "Seu CT";
  const safeTitle = noticeTitle.trim() || "Novo aviso do professor.";
  return {
    title: safeCt,
    body: safeTitle.slice(0, 120),
    url: "/turma",
    tag: "selye-ct-aviso",
    moment: "aviso_ct",
  };
}
