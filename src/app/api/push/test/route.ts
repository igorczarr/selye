import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getOrCreateDemoUser } from "@/actions/workout";
import { buildDirectPushPayload } from "@/core/notifications/push-policy";
import { sendPushToUser } from "@/lib/web-push";

export async function POST() {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const user = await getOrCreateDemoUser();
  const result = await sendPushToUser(
    user.id,
    buildDirectPushPayload("test"),
    { bypassQuietHours: true }
  );

  if (!result.configured) {
    return NextResponse.json(
      { ok: false, error: "Notificações ainda não configuradas no servidor." },
      { status: 503 }
    );
  }

  if (result.sent === 0) {
    return NextResponse.json(
      {
        ok: false,
        error: "Nenhum aparelho ativo para receber o aviso. Ative acima primeiro.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, sent: result.sent });
}
