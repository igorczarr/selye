import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "@/actions/workout";

export async function GET() {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const user = await getOrCreateDemoUser();
  const rows = await db
    .select({
      id: schema.userPasskeys.id,
      deviceName: schema.userPasskeys.deviceName,
      createdAt: schema.userPasskeys.createdAt,
      lastUsedAt: schema.userPasskeys.lastUsedAt,
    })
    .from(schema.userPasskeys)
    .where(eq(schema.userPasskeys.userId, user.id))
    .orderBy(desc(schema.userPasskeys.createdAt));

  return NextResponse.json({ passkeys: rows });
}

export async function DELETE(req: Request) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id || typeof body.id !== "string") {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  const user = await getOrCreateDemoUser();
  await db
    .delete(schema.userPasskeys)
    .where(
      and(
        eq(schema.userPasskeys.id, body.id),
        eq(schema.userPasskeys.userId, user.id)
      )
    );

  return NextResponse.json({ ok: true });
}
