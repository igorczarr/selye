import * as webPush from "web-push";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  getLocalHourInTimezone,
  isWithinQuietHours,
  type PushPayload,
} from "@/core/notifications/push-policy";

let vapidInitialized = false;

export function getVapidPublicKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    getVapidPublicKey() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim()
  );
}

function ensureVapidConfigured(): boolean {
  if (!isWebPushConfigured()) return false;
  if (!vapidInitialized) {
    webPush.setVapidDetails(
      process.env.VAPID_SUBJECT!.trim(),
      getVapidPublicKey(),
      process.env.VAPID_PRIVATE_KEY!.trim()
    );
    vapidInitialized = true;
  }
  return true;
}

export interface SendPushResult {
  sent: number;
  failed: number;
  skippedQuietHours: number;
  removedExpired: number;
  configured: boolean;
}

export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
  options?: { bypassQuietHours?: boolean; now?: Date; timeZone?: string }
): Promise<SendPushResult> {
  if (!ensureVapidConfigured()) {
    return {
      sent: 0,
      failed: 0,
      skippedQuietHours: 0,
      removedExpired: 0,
      configured: false,
    };
  }

  const subs = await db
    .select()
    .from(schema.pushSubscriptions)
    .where(eq(schema.pushSubscriptions.userId, userId));

  const currentHour = getLocalHourInTimezone(
    options?.now || new Date(),
    options?.timeZone || "America/Sao_Paulo"
  );

  let sent = 0;
  let failed = 0;
  let skippedQuietHours = 0;
  let removedExpired = 0;

  const serialized = JSON.stringify(payload);

  for (const sub of subs) {
    if (!sub.enabled) continue;

    if (
      !options?.bypassQuietHours &&
      isWithinQuietHours(currentHour, sub.quietStartHour, sub.quietEndHour)
    ) {
      skippedQuietHours += 1;
      continue;
    }

    try {
      await webPush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        serialized,
        { TTL: 60 * 60 }
      );
      sent += 1;
    } catch (err: unknown) {
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;

      if (statusCode === 404 || statusCode === 410) {
        await db
          .delete(schema.pushSubscriptions)
          .where(eq(schema.pushSubscriptions.id, sub.id));
        removedExpired += 1;
      } else {
        failed += 1;
      }
    }
  }

  return {
    sent,
    failed,
    skippedQuietHours,
    removedExpired,
    configured: true,
  };
}
