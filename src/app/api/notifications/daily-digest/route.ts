import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { isWebPushConfigured, sendPushToUser } from "@/lib/web-push";

export async function GET() {
  try {
    const pushSummary = { users: 0, sent: 0, skippedQuietHours: 0, failed: 0 };

    if (isWebPushConfigured()) {
      const activeSubs = await db
        .select({ userId: schema.pushSubscriptions.userId })
        .from(schema.pushSubscriptions)
        .where(eq(schema.pushSubscriptions.enabled, true));

      const uniqueUserIds = Array.from(new Set(activeSubs.map((s) => s.userId)));
      const payload = {
        title: "Selye · Pronto pro game?",
        body: "Bora soltar esse corpo hoje? 15 min e você já tá ligado.",
        url: "/",
        tag: "selye-daily-auto",
      };

      for (const userId of uniqueUserIds) {
        const res = await sendPushToUser(userId, payload, {
          bypassQuietHours: false,
        });
        pushSummary.users += 1;
        pushSummary.sent += res.sent;
        pushSummary.skippedQuietHours += res.skippedQuietHours;
        pushSummary.failed += res.failed;
      }
    }

    return NextResponse.json({
      status: "ok",
      mode: "push_only",
      push: pushSummary,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao disparar push diário.";
    return NextResponse.json({ status: "error", error: message }, { status: 500 });
  }
}

export async function POST() {
  return GET();
}
