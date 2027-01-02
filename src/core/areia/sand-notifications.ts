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

export type PartnerNudgeCode =
  | "paguei_o_meu"
  | "bora_quadra"
  | "desafia_salto"
  | "to_indo"
  | "ja_fui"
  | "tamo_junto";

export const PARTNER_NUDGE_PRESETS: Record<
  PartnerNudgeCode,
  { shortLabelPt: string; messagePt: string }
> = {
  paguei_o_meu: {
    shortLabelPt: "Paguei o meu",
    messagePt: "Já paguei o treino de hoje. Cadê o seu?",
  },
  bora_quadra: {
    shortLabelPt: "Partiu quadra",
    messagePt: "Partiu quadra? Tô te esperando no aquecimento!",
  },
  desafia_salto: {
    shortLabelPt: "Desafio salto",
    messagePt: "Quero ver bater meu salto essa semana!",
  },
  to_indo: {
    shortLabelPt: "Tô indo!",
    messagePt: "Tô indo! Já vou colar no treino.",
  },
  ja_fui: {
    shortLabelPt: "Já fui!",
    messagePt: "Já fui! Treino pago e streak viva.",
  },
  tamo_junto: {
    shortLabelPt: "Tamo junto",
    messagePt: "Tamo junto! Rumo ao campeonato.",
  },
};

export function selectDailyAutoNotification(
  ctx: DailyAutoNotificationContext
): AreiaPushPayload | null {
  if (ctx.alreadySentAutoToday) return null;
  if (isWithinQuietHours(ctx.localHour, 22, 7)) return null;

  if (ctx.daysUntilChampionship === 14) {
    return {
      title: "Selye",
      body: "Faltam 14 dias pro campeonato! Hora de afinar o salto.",
      url: "/plano",
      tag: "selye-marco-14",
      moment: "marco",
    };
  }
  if (ctx.daysUntilChampionship === 7) {
    return {
      title: "Selye",
      body: "Uma semana pro game! Menos volume, perna fresca.",
      url: "/plano",
      tag: "selye-marco-7",
      moment: "marco",
    };
  }
  if (ctx.daysUntilChampionship === 2) {
    return {
      title: "Selye",
      body: "Faltam 2 dias! Só ativação leve e descansar bonito.",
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
      body: `${cleanName} já pagou o treino de hoje. Vai deixar barato?`,
      url: "/",
      tag: "selye-dupla",
      moment: "dupla",
    };
  }

  if (ctx.isCtOrMatchDayEvening && !ctx.matchLoggedToday) {
    return {
      title: "Selye",
      body: "E aí, deu bom na quadra? Anota o placar antes que esqueça.",
      url: "/perfil?aba=jogos&novo=1",
      tag: "selye-depois-jogo",
      moment: "depois_jogo",
    };
  }

  if (ctx.hasSessionToday && !ctx.athleteTrainedToday) {
    return {
      title: "Selye",
      body: "Bora soltar esse corpo? 15 min e você já tá pronto pro game.",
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
  return {
    title: ctName.trim() || "Seu CT",
    body: (noticeTitle.trim() || "Novo aviso do professor.").slice(0, 120),
    url: "/turma",
    tag: "selye-ct-aviso",
    moment: "aviso_ct",
  };
}

export function buildPartnerNudgeNotification(
  senderFirstName: string,
  senderUserId: string,
  code: PartnerNudgeCode
): { title: string; body: string; category: string; actionUrl: string } {
  const cleanName = senderFirstName.trim().split(/\s+/)[0] || "Sua dupla";
  const preset = PARTNER_NUDGE_PRESETS[code] ?? PARTNER_NUDGE_PRESETS.tamo_junto;
  return {
    title: `${cleanName} te deu um toque`,
    body: preset.messagePt,
    category: `partner_nudge:${senderUserId}`,
    actionUrl: "/turma",
  };
}
