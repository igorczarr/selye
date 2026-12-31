import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getOrCreateDemoUser } from "@/actions/workout";
import {
  PASSKEY_CHALLENGE_COOKIE,
  PASSKEY_CHALLENGE_TTL_MS,
  resolveWebAuthnContext,
  signChallengeToken,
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
    return NextResponse.json({ error: "Entre na sua conta primeiro." }, { status: 401 });
  }

  try {
    const user = await getOrCreateDemoUser();
    const existing = await db
      .select({
        credentialId: schema.userPasskeys.credentialId,
        transports: schema.userPasskeys.transports,
      })
      .from(schema.userPasskeys)
      .where(eq(schema.userPasskeys.userId, user.id));

    const ctx = resolveWebAuthnContext(req.url, {
      host: req.headers.get("x-forwarded-host") || req.headers.get("host"),
      origin: req.headers.get("origin"),
      proto: req.headers.get("x-forwarded-proto"),
    });

    const options = await generateRegistrationOptions({
      rpName: ctx.rpName,
      rpID: ctx.rpID,
      userID: Buffer.from(user.id, "utf8"),
      userName: user.email,
      userDisplayName: user.name || user.email,
      attestationType: "none",
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        requireResidentKey: true,
        userVerification: "required",
      },
      excludeCredentials: existing.map((item) => ({
        id: item.credentialId,
        transports: (item.transports || undefined) as AuthenticatorTransport[] | undefined,
      })),
    });

    const signedCookie = signChallengeToken(
      {
        challenge: options.challenge,
        purpose: "register",
        userId: user.id,
        exp: Date.now() + PASSKEY_CHALLENGE_TTL_MS,
      },
      getSigningSecret()
    );

    const res = NextResponse.json(options);
    res.cookies.set(PASSKEY_CHALLENGE_COOKIE, signedCookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: ctx.origin.startsWith("https://"),
      path: "/",
      maxAge: Math.floor(PASSKEY_CHALLENGE_TTL_MS / 1000),
    });
    return res;
  } catch (err) {
    console.error("[passkey/register/options]", err);
    return NextResponse.json(
      { error: "Não foi possível preparar a biometria." },
      { status: 500 }
    );
  }
}
