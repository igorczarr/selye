import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveWebAuthnContext,
  signChallengeToken,
  verifyChallengeToken,
  formatDeviceLabel,
} from "./passkey-helpers";

describe("Passkey Helpers", () => {
  it("resolve contexto WebAuthn corretamente em localhost", () => {
    const ctx = resolveWebAuthnContext("http://localhost:3000/api/auth/passkey", {
      host: "localhost:3000",
      origin: "http://localhost:3000",
    });
    assert.equal(ctx.rpID, "localhost");
    assert.equal(ctx.origin, "http://localhost:3000");
    assert.equal(ctx.rpName, "Selye");
  });

  it("resolve contexto WebAuthn em producao com proxy HTTPS", () => {
    const ctx = resolveWebAuthnContext("http://internal/api/auth/passkey", {
      host: "app.selye.com.br",
      proto: "https",
    });
    assert.equal(ctx.rpID, "app.selye.com.br");
    assert.equal(ctx.origin, "https://app.selye.com.br");
  });

  it("assina e valida challenge token com proposito correto", () => {
    const secret = "test-secret-key-123";
    const now = 1_700_000_000_000;
    const token = signChallengeToken(
      {
        challenge: "abc123456789xyz",
        purpose: "login",
        exp: now + 60_000,
      },
      secret
    );

    const valid = verifyChallengeToken(token, "login", secret, now + 10_000);
    assert.ok(valid);
    assert.equal(valid.challenge, "abc123456789xyz");

    assert.equal(verifyChallengeToken(token, "register", secret, now + 10_000), null);
    assert.equal(verifyChallengeToken(token, "login", "wrong-secret", now + 10_000), null);
    assert.equal(verifyChallengeToken(token, "login", secret, now + 61_000), null);
  });

  it("rejeita token adulterado", () => {
    const secret = "test-secret-key-123";
    const token = signChallengeToken(
      { challenge: "abc123456789xyz", purpose: "register", userId: "u1", exp: Date.now() + 60_000 },
      secret
    );
    const tampered = `${token.slice(0, -2)}AA`;
    assert.equal(verifyChallengeToken(tampered, "register", secret), null);
  });

  it("formata rotulo amigavel do dispositivo em PT-BR", () => {
    assert.equal(
      formatDeviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)"),
      "iPhone · Face ID"
    );
    assert.equal(
      formatDeviceLabel("Mozilla/5.0 (Linux; Android 16; Pixel 9)"),
      "Android · Digital"
    );
    assert.equal(formatDeviceLabel("Mozilla/5.0 (iPad; CPU OS 18_0)"), "iPad · Biometria");
    assert.equal(formatDeviceLabel("Mozilla/5.0 (Macintosh; Intel Mac OS X)"), "Mac · Touch ID");
    assert.equal(formatDeviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64)"), "Windows Hello");
    assert.equal(formatDeviceLabel(""), "Este dispositivo");
  });
});
