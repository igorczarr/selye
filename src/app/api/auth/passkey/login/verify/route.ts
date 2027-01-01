import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clerkClient } from "@clerk/nextjs/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  PASSKEY_CHALLENGE_COOKIE,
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
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(PASSKEY_CHALLENGE_COOKIE)?.value;
    const challengePayload = verifyChallengeToken(
      rawToken,
      "login",
      getSigningSecret()
    );
    if (!challengePayload) {
      return NextResponse.json(
        { error: "Solicitação expirada. Tente novamente." },
        { status: 400 }
      );
    }

    const body = (await req.json()) as AuthenticationResponseJSON;
    if (!body?.id) {
      return NextResponse.json(
        { error: "Credencial biométrica inválida." },
        { status: 400 }
      );
    }

    const [record] = await db
      .select()
      .from(schema.userPasskeys)
      .where(eq(schema.userPasskeys.credentialId, body.id))
      .limit(1);

    if (!record) {
      return NextResponse.json(
        {
          error:
            "Nenhuma biometria cadastrada neste aparelho. Entre com sua conta e ative em Eu.",
        },
        { status: 404 }
      );
    }

    const ctx = resolveWebAuthnContext(req.url, {
      host: req.headers.get("x-forwarded-host") || req.headers.get("host"),
      origin: req.headers.get("origin"),
      proto: req.headers.get("x-forwarded-proto"),
    });

    const verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: challengePayload.challenge,
      expectedOrigin: ctx.origin,
      expectedRPID: ctx.rpID,
      requireUserVerification: true,
      credential: {
        id: record.credentialId,
        publicKey: new Uint8Array(Buffer.from(record.publicKey, "base64url")),
        counter: record.counter,
        transports: (record.transports || undefined) as AuthenticatorTransport[] | undefined,
      },
    });

    if (!verification.verified) {
      return NextResponse.json(
        { error: "Falha ao validar Face ID / Digital." },
        { status: 401 }
      );
    }

    await db
      .update(schema.userPasskeys)
      .set({
        counter: verification.authenticationInfo.newCounter,
        lastUsedAt: new Date(),
      })
      .where(eq(schema.userPasskeys.id, record.id));

    const client = await clerkClient();
    const signInToken = await client.signInTokens.createSignInToken({
      userId: record.clerkUserId,
      expiresInSeconds: 60,
    });

    const res = NextResponse.json({
      ok: true,
      ticket: signInToken.token,
      url: signInToken.url,
    });
    res.cookies.delete(PASSKEY_CHALLENGE_COOKIE);
    return res;
  } catch (err) {
    console.error("[passkey/login/verify]", err);
    return NextResponse.json(
      {
        error:
          "Nenhuma biometria cadastrada neste aparelho. Entre com sua conta e ative em Eu.",
      },
      { status: 401 }
    );
  }
}
