import crypto from "node:crypto";

export const PASSKEY_CHALLENGE_COOKIE = "selye_passkey_challenge";
export const PASSKEY_RP_NAME = "Selye";
export const PASSKEY_CHALLENGE_TTL_MS = 5 * 60 * 1000;

export interface WebAuthnContext {
  rpID: string;
  origin: string;
  rpName: string;
}

export interface ChallengeTokenPayload {
  challenge: string;
  purpose: "register" | "login";
  userId?: string;
  exp: number;
}

export function resolveWebAuthnContext(
  requestUrl: string,
  headers: {
    host?: string | null;
    origin?: string | null;
    proto?: string | null;
  }
): WebAuthnContext {
  const parsedUrl = new URL(requestUrl);
  const rawOrigin = headers.origin?.trim() || "";
  let originUrl: URL | null = null;

  if (rawOrigin) {
    try {
      originUrl = new URL(rawOrigin);
    } catch {
      originUrl = null;
    }
  }

  const forwardedHost = headers.host?.split(",")[0]?.trim() || "";
  const hostWithPort = originUrl?.host || forwardedHost || parsedUrl.host;
  const hostname = originUrl?.hostname || hostWithPort.split(":")[0] || parsedUrl.hostname;
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".local");

  const rawProto = headers.proto?.split(",")[0]?.trim();
  const protocol =
    originUrl?.protocol ||
    (rawProto ? `${rawProto.replace(/:$/, "")}:` : isLocal ? parsedUrl.protocol : "https:");

  return {
    rpID: hostname,
    origin: `${protocol}//${hostWithPort}`,
    rpName: PASSKEY_RP_NAME,
  };
}

function getHmac(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function signChallengeToken(
  payload: ChallengeTokenPayload,
  secret: string
): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = getHmac(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifyChallengeToken(
  token: string | null | undefined,
  expectedPurpose: "register" | "login",
  secret: string,
  nowMs: number = Date.now()
): ChallengeTokenPayload | null {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = getHmac(encoded, secret);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as ChallengeTokenPayload;

    if (
      !parsed ||
      typeof parsed.challenge !== "string" ||
      parsed.challenge.length < 8 ||
      parsed.purpose !== expectedPurpose ||
      typeof parsed.exp !== "number" ||
      parsed.exp < nowMs
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function formatDeviceLabel(userAgent?: string | null): string {
  const ua = userAgent || "";
  if (/iPhone/i.test(ua)) return "iPhone · Face ID";
  if (/iPad/i.test(ua)) return "iPad · Biometria";
  if (/Android/i.test(ua)) return "Android · Digital";
  if (/Macintosh|Mac OS X/i.test(ua)) return "Mac · Touch ID";
  if (/Windows/i.test(ua)) return "Windows Hello";
  return "Este dispositivo";
}
