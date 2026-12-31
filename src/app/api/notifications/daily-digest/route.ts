import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendDailyPlanEmailReminder } from "@/actions/planning";
import { buildDirectPushPayload } from "@/core/notifications/push-policy";
import { isWebPushConfigured, sendPushToUser } from "@/lib/web-push";

export async function GET() {
  try {
    const result = await sendDailyPlanEmailReminder();

    const pushSummary = { users: 0, sent: 0, skippedQuietHours: 0, failed: 0 };
    if (isWebPushConfigured()) {
      const activeSubs = await db
        .select({ userId: schema.pushSubscriptions.userId })
        .from(schema.pushSubscriptions)
        .where(eq(schema.pushSubscriptions.enabled, true));

      const uniqueUserIds = Array.from(new Set(activeSubs.map((s) => s.userId)));
      const payload = buildDirectPushPayload("morning_checkin");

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

    return NextResponse.json(
      {
        status: result.ok ? "sent" : "failed",
        ...result,
        push: pushSummary,
      },
      { status: result.ok ? 200 : 500 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao disparar resumo diário.";
    return NextResponse.json(
      {
        status: "error",
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function POST() {
  return GET();
}
