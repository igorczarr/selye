export type DirectPushKind =
  | "morning_checkin"
  | "workout_ready"
  | "milestone"
  | "dupla"
  | "after_game"
  | "test";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export function isWithinQuietHours(
  hour: number,
  quietStartHour: number,
  quietEndHour: number
): boolean {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const start = ((Math.floor(quietStartHour) % 24) + 24) % 24;
  const end = ((Math.floor(quietEndHour) % 24) + 24) % 24;

  if (start === end) return false;
  if (start < end) {
    return h >= start && h < end;
  }
  // Faixa que atravessa a meia-noite (ex: 22h -> 07h)
  return h >= start || h < end;
}

export function getLocalHourInTimezone(
  date: Date = new Date(),
  timeZone: string = "America/Sao_Paulo"
): number {
  try {
    const formatted = new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      hour12: false,
      timeZone,
    }).format(date);
    const parsed = Number.parseInt(formatted, 10);
    if (Number.isFinite(parsed)) {
      return parsed % 24;
    }
  } catch {
    return (date.getUTCHours() + 21) % 24;
  }
  return (date.getUTCHours() + 21) % 24;
}

export function buildDirectPushPayload(
  kind: DirectPushKind,
  context?: { routineTitle?: string | null }
): PushPayload {
  switch (kind) {
    case "morning_checkin":
      return {
        title: "Selye",
        body: "Como você acordou? Faça seu check-in em 5 segundos.",
        url: "/",
        tag: "selye-checkin",
      };
    case "workout_ready": {
      const cleanTitle = context?.routineTitle?.trim();
      return {
        title: "Selye",
        body: cleanTitle
          ? `Treino de hoje pronto: ${cleanTitle}.`
          : "Seu treino de hoje está pronto.",
        url: "/",
        tag: "selye-workout",
      };
    }
    case "milestone":
      return {
        title: "Selye",
        body: context?.routineTitle?.trim() || "Faltam 14 dias. Começa a afinar.",
        url: "/plano",
        tag: "selye-marco",
      };
    case "dupla":
      return {
        title: "Selye",
        body: context?.routineTitle?.trim() || "Sua dupla treinou. Falta o seu.",
        url: "/",
        tag: "selye-dupla",
      };
    case "after_game":
      return {
        title: "Selye",
        body: "Como foi? Registra em 20 segundos.",
        url: "/perfil?aba=jogos&novo=1",
        tag: "selye-depois-jogo",
      };
    case "test":
    default:
      return {
        title: "Selye",
        body: "Notificações ativadas neste aparelho.",
        url: "/perfil",
        tag: "selye-test",
      };
  }
}
