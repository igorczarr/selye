import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { isWebPushConfigured } from "@/lib/web-push";
import { dispatchDailyAutoPushForUser } from "@/actions/areia-daily-digest-helper";

export async function GET() {
  try {
    const pushSummary = {
      users: 0,
      evaluated: 0,
      sent: 0,
      skippedAlreadySent: 0,
      skippedQuietHours: 0,
      noTrigger: 0,
      failed: 0,
    };

    if (isWebPushConfigured()) {
      const activeSubs = await db
        .select({ userId: schema.pushSubscriptions.userId })
        .from(schema.pushSubscriptions)
        .where(eq(schema.pushSubscriptions.enabled, true));

      const uniqueUserIds = Array.from(new Set(activeSubs.map((s) => s.userId)));
      for (const userId of uniqueUserIds) {
        pushSummary.users += 1;
        pushSummary.evaluated += 1;
        const res = await dispatchDailyAutoPushForUser(userId);
        pushSummary.sent += res.sent;
        pushSummary.skippedQuietHours += res.skippedQuietHours;
        pushSummary.failed += res.failed;
        if (res.status === "skipped_already_sent") pushSummary.skippedAlreadySent += 1;
        if (res.status === "no_trigger") pushSummary.noTrigger += 1;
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
