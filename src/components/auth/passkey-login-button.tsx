"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { markPasskeyEnrolled } from "@/lib/passkey-client-flag";
import { ScanFace, Fingerprint, Loader2 } from "lucide-react";

const emptySubscribe = () => () => {};
const getPasskeySupported = () =>
  typeof window !== "undefined" && Boolean(window.PublicKeyCredential);

interface PasskeyLoginButtonProps {
  variant?: "compact" | "hero";
}

export function PasskeyLoginButton({
  variant = "compact",
}: PasskeyLoginButtonProps) {
  const router = useRouter();
  const clerk = useClerk();
  const supported = useSyncExternalStore(
    emptySubscribe,
    getPasskeySupported,
    () => false
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!supported) return null;

  const isHero = variant === "hero";

  const handleBiometricLogin = async () => {
    setErrorMsg(null);
    setLoading(true);

    try {
      const optionsRes = await fetch("/api/auth/passkey/login/options", {
        method: "POST",
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) {
        setErrorMsg(
          options?.error || "Não foi possível iniciar o acesso biométrico."
        );
        return;
      }

      const { startAuthentication } = await import("@simplewebauthn/browser");
      const assertion = await startAuthentication({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkey/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assertion),
      });
      const verified = (await verifyRes.json()) as {
        ok?: boolean;
        ticket?: string;
        url?: string;
        error?: string;
      };

      if (!verifyRes.ok || !verified?.ticket) {
        setErrorMsg(
          verified?.error ||
            "Nenhuma biometria cadastrada neste aparelho. Entre com sua conta e ative em Eu."
        );
        return;
      }

      markPasskeyEnrolled(true);

      const signInResource = clerk.client?.signIn;
      if (signInResource && typeof signInResource.create === "function") {
        try {
          const attempt = await signInResource.create({
            strategy: "ticket",
            ticket: verified.ticket,
          });
          if (attempt?.createdSessionId) {
            await clerk.setActive({ session: attempt.createdSessionId });
            router.replace("/");
            router.refresh();
            return;
          }
        } catch {
          // Cai para o redirect oficial de SignInToken.url abaixo
        }
      }

      if (verified.url) {
        window.location.href = verified.url;
        return;
      }

      setErrorMsg("Não foi possível concluir o acesso. Tente novamente.");
    } catch (err: unknown) {
      const name =
        typeof err === "object" && err !== null && "name" in err
          ? String((err as { name?: string }).name)
          : "";
      if (name === "NotAllowedError" || name === "AbortError") {
        setErrorMsg(null);
      } else {
        setErrorMsg(
          "Nenhuma biometria cadastrada neste aparelho. Entre com sua conta e ative em Eu."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={isHero ? "flex flex-col gap-3" : "mb-5 flex flex-col gap-3"}>
      <button
        type="button"
        onClick={handleBiometricLogin}
        disabled={loading}
        className={`w-full px-4 rounded-xl bg-lima text-grafite font-semibold flex items-center justify-center gap-2.5 shadow-[var(--shadow-glow-lima)] transition-all duration-100 hover:brightness-105 active:scale-[0.98] disabled:opacity-60 cursor-pointer ${
          isHero ? "h-14 text-base" : "min-h-12 text-sm"
        }`}
      >
        {loading ? (
          <Loader2 size={isHero ? 20 : 18} className="animate-spin" />
        ) : (
          <span className="inline-flex items-center gap-1">
            <ScanFace size={isHero ? 21 : 18} />
            <Fingerprint size={isHero ? 19 : 16} />
          </span>
        )}
        <span>
          {loading ? "Validando..." : "Entrar com Face ID / Digital"}
        </span>
      </button>

      {errorMsg && (
        <p
          role="alert"
          className="text-xs text-red-500 text-center leading-snug px-1"
        >
          {errorMsg}
        </p>
      )}

      {!isHero && (
        <div className="flex items-center gap-3 pt-1">
          <span className="h-px flex-1 bg-line" />
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-muted">
            ou
          </span>
          <span className="h-px flex-1 bg-line" />
        </div>
      )}
    </div>
  );
}
