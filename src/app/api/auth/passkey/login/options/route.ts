import { NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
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
  try {
    const ctx = resolveWebAuthnContext(req.url, {
      host: req.headers.get("x-forwarded-host") || req.headers.get("host"),
      origin: req.headers.get("origin"),
      proto: req.headers.get("x-forwarded-proto"),
    });

    const options = await generateAuthenticationOptions({
      rpID: ctx.rpID,
      userVerification: "required",
    });

    const signedCookie = signChallengeToken(
      {
        challenge: options.challenge,
        purpose: "login",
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
    console.error("[passkey/login/options]", err);
    return NextResponse.json(
      { error: "Não foi possível iniciar o acesso biométrico." },
      { status: 500 }
    );
  }
}
