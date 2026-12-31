export type DirectPushKind = "morning_checkin" | "workout_ready" | "test";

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
    // Fallback para UTC-3 aproximado caso timezone seja invalido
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
