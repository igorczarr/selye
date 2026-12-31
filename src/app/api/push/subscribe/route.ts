import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "@/actions/workout";
import { getVapidPublicKey, isWebPushConfigured } from "@/lib/web-push";

function clampHour(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(23, Math.floor(n)));
}

export async function GET() {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const user = await getOrCreateDemoUser();
  const subs = await db
    .select({
      id: schema.pushSubscriptions.id,
      enabled: schema.pushSubscriptions.enabled,
      quietStartHour: schema.pushSubscriptions.quietStartHour,
      quietEndHour: schema.pushSubscriptions.quietEndHour,
      reminderHour: schema.pushSubscriptions.reminderHour,
    })
    .from(schema.pushSubscriptions)
    .where(eq(schema.pushSubscriptions.userId, user.id));

  const first = subs[0];

  return NextResponse.json({
    configured: isWebPushConfigured(),
    publicKey: getVapidPublicKey() || null,
    subscribed: subs.length > 0,
    subscriptionCount: subs.length,
    enabled: first ? first.enabled : false,
    quietStartHour: first ? first.quietStartHour : 22,
    quietEndHour: first ? first.quietEndHour : 7,
    reminderHour: first ? first.reminderHour : 8,
  });
}

export async function POST(req: Request) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
    quietStartHour?: number;
    quietEndHour?: number;
    reminderHour?: number;
  } | null;

  if (
    !body?.endpoint ||
    !body.keys?.p256dh ||
    !body.keys?.auth ||
    typeof body.endpoint !== "string"
  ) {
    return NextResponse.json(
      { error: "Dados de assinatura inválidos." },
      { status: 400 }
    );
  }

  const user = await getOrCreateDemoUser();
  const userAgent = req.headers.get("user-agent") || null;

  await db
    .insert(schema.pushSubscriptions)
    .values({
      userId: user.id,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
      userAgent,
      enabled: true,
      quietStartHour: clampHour(body.quietStartHour, 22),
      quietEndHour: clampHour(body.quietEndHour, 7),
      reminderHour: clampHour(body.reminderHour, 8),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.pushSubscriptions.endpoint,
      set: {
        userId: user.id,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        userAgent,
        enabled: true,
        updatedAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    enabled?: boolean;
    quietStartHour?: number;
    quietEndHour?: number;
    reminderHour?: number;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const user = await getOrCreateDemoUser();
  const updateData: {
    enabled?: boolean;
    quietStartHour?: number;
    quietEndHour?: number;
    reminderHour?: number;
    updatedAt: Date;
  } = { updatedAt: new Date() };

  if (typeof body.enabled === "boolean") updateData.enabled = body.enabled;
  if (typeof body.quietStartHour === "number") {
    updateData.quietStartHour = clampHour(body.quietStartHour, 22);
  }
  if (typeof body.quietEndHour === "number") {
    updateData.quietEndHour = clampHour(body.quietEndHour, 7);
  }
  if (typeof body.reminderHour === "number") {
    updateData.reminderHour = clampHour(body.reminderHour, 8);
  }

  await db
    .update(schema.pushSubscriptions)
    .set(updateData)
    .where(eq(schema.pushSubscriptions.userId, user.id));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { endpoint?: string };
  const user = await getOrCreateDemoUser();

  if (body?.endpoint && typeof body.endpoint === "string") {
    await db
      .delete(schema.pushSubscriptions)
      .where(
        and(
          eq(schema.pushSubscriptions.userId, user.id),
          eq(schema.pushSubscriptions.endpoint, body.endpoint)
        )
      );
  } else {
    await db
      .delete(schema.pushSubscriptions)
      .where(eq(schema.pushSubscriptions.userId, user.id));
  }

  return NextResponse.json({ ok: true });
}
