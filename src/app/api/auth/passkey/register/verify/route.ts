import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { auth } from "@clerk/nextjs/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "@/actions/workout";
import {
  PASSKEY_CHALLENGE_COOKIE,
  formatDeviceLabel,
  resolveWebAuthnContext,
  verifyChallengeToken,
} from "@/core/auth/passkey-helpers";

function getSigningSecret(): string {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) {
    throw new Error("CLERK_SECRET_KEY ausente.");
  }
  return secret;
}

export async function POST(req: Request) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(PASSKEY_CHALLENGE_COOKIE)?.value;
    const challengePayload = verifyChallengeToken(
      rawToken,
      "register",
      getSigningSecret()
    );
    if (!challengePayload) {
      return NextResponse.json(
        { error: "Sessão de cadastro expirada. Tente novamente." },
        { status: 400 }
      );
    }

    const user = await getOrCreateDemoUser();
    if (challengePayload.userId && challengePayload.userId !== user.id) {
      return NextResponse.json({ error: "Desafio inválido." }, { status: 403 });
    }

    const body = (await req.json()) as RegistrationResponseJSON;
    const ctx = resolveWebAuthnContext(req.url, {
      host: req.headers.get("x-forwarded-host") || req.headers.get("host"),
      origin: req.headers.get("origin"),
      proto: req.headers.get("x-forwarded-proto"),
    });

    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: challengePayload.challenge,
      expectedOrigin: ctx.origin,
      expectedRPID: ctx.rpID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { error: "Não foi possível validar a biometria." },
        { status: 400 }
      );
    }

    const { credential } = verification.registrationInfo;
    const publicKeyBase64 = Buffer.from(credential.publicKey).toString("base64url");
    const deviceName = formatDeviceLabel(req.headers.get("user-agent"));

    const [saved] = await db
      .insert(schema.userPasskeys)
      .values({
        userId: user.id,
        clerkUserId,
        credentialId: credential.id,
        publicKey: publicKeyBase64,
        counter: credential.counter,
        transports: credential.transports || [],
        deviceName,
        lastUsedAt: new Date(),
      })
      .returning({
        id: schema.userPasskeys.id,
        deviceName: schema.userPasskeys.deviceName,
        createdAt: schema.userPasskeys.createdAt,
        lastUsedAt: schema.userPasskeys.lastUsedAt,
      });

    const res = NextResponse.json({ ok: true, passkey: saved });
    res.cookies.delete(PASSKEY_CHALLENGE_COOKIE);
    return res;
  } catch (err) {
    console.error("[passkey/register/verify]", err);
    return NextResponse.json(
      { error: "Erro ao salvar biometria neste aparelho." },
      { status: 400 }
    );
  }
}
