"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "./workout";
import { isWebPushConfigured, sendPushToUser } from "@/lib/web-push";
import {
  buildPartnerNudgeNotification,
  type PartnerNudgeCode,
} from "@/core/areia/sand-notifications";

export interface CleanNotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  actionUrl: string | null;
  isRead: boolean;
  createdAt: string;
  senderUserId: string | null;
}

export interface CleanNotificationsFeed {
  items: CleanNotificationItem[];
  unreadCount: number;
}

function parseSenderUserId(category: string): string | null {
  if (!category.startsWith("partner_nudge:")) return null;
  const id = category.slice("partner_nudge:".length).trim();
  return id.length > 0 ? id : null;
}

export async function getCleanNotificationsFeed(): Promise<CleanNotificationsFeed> {
  const user = await getOrCreateDemoUser();
  const rows = await db
    .select({
      id: schema.notifications.id,
      category: schema.notifications.category,
      title: schema.notifications.title,
      body: schema.notifications.body,
      actionUrl: schema.notifications.actionUrl,
      isRead: schema.notifications.isRead,
      createdAt: schema.notifications.createdAt,
    })
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, user.id))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(25);

  const items: CleanNotificationItem[] = rows.map((r) => ({
    id: r.id,
    category: r.category,
    title: r.title,
    body: r.body,
    actionUrl: r.actionUrl,
    isRead: r.isRead,
    createdAt: r.createdAt.toISOString(),
    senderUserId: parseSenderUserId(r.category),
  }));

  return {
    items,
    unreadCount: items.filter((i) => !i.isRead).length,
  };
}

export async function markCleanNotificationRead(notificationId: string) {
  const user = await getOrCreateDemoUser();
  await db
    .update(schema.notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(
      and(
        eq(schema.notifications.id, notificationId),
        eq(schema.notifications.userId, user.id)
      )
    );
  revalidatePath("/");
  return { ok: true as const };
}

export async function markAllCleanNotificationsRead() {
  const user = await getOrCreateDemoUser();
  await db
    .update(schema.notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(
      and(
        eq(schema.notifications.userId, user.id),
        eq(schema.notifications.isRead, false)
      )
    );
  revalidatePath("/");
  return { ok: true as const };
}

export async function clearReadNotifications() {
  const user = await getOrCreateDemoUser();
  await db
    .delete(schema.notifications)
    .where(
      and(
        eq(schema.notifications.userId, user.id),
        eq(schema.notifications.isRead, true)
      )
    );
  revalidatePath("/");
  return { ok: true as const };
}

export async function sendPartnerNudgeAction(input: {
  targetUserId: string;
  code: PartnerNudgeCode;
  replyToNotificationId?: string;
}) {
  const user = await getOrCreateDemoUser();
  if (!input.targetUserId || input.targetUserId === user.id) {
    return { ok: false as const, error: "Escolha um parceiro para mandar o toque." };
  }

  if (input.replyToNotificationId) {
    await db
      .update(schema.notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(schema.notifications.id, input.replyToNotificationId),
          eq(schema.notifications.userId, user.id)
        )
      );
  }

  const built = buildPartnerNudgeNotification(user.name, user.id, input.code);

  await db.insert(schema.notifications).values({
    userId: input.targetUserId,
    category: built.category,
    title: built.title,
    body: built.body,
    actionUrl: built.actionUrl,
    isRead: false,
  });

  if (isWebPushConfigured()) {
    await sendPushToUser(
      input.targetUserId,
      {
        title: built.title,
        body: built.body,
        url: built.actionUrl,
        tag: `selye-nudge-${user.id}`,
      },
      { bypassQuietHours: false }
    ).catch((err: unknown) => {
      return err instanceof Error ? err.message : "push_skipped";
    });
  }

  revalidatePath("/");
  revalidatePath("/turma");
  return { ok: true as const, message: built.body };
}
