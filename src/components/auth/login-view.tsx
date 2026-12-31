"use client";

import { useState, useSyncExternalStore } from "react";
import { SignIn } from "@clerk/nextjs";
import { ScanFace } from "lucide-react";
import { AuthFormFallback, AuthShell } from "@/components/auth/auth-shell";
import { clerkAppearance } from "@/components/auth/clerk-appearance";
import { PasskeyLoginButton } from "@/components/auth/passkey-login-button";
import { useViewport } from "@/hooks/use-viewport";
import { isPasskeyEnrolledLocally } from "@/lib/passkey-client-flag";

const emptySubscribe = () => () => {};

export function LoginView() {
  const { isMobile } = useViewport();
  const enrolled = useSyncExternalStore(
    emptySubscribe,
    isPasskeyEnrolledLocally,
    () => false
  );
  const [showFallbackForm, setShowFallbackForm] = useState(false);

  const isFaceIdOnlyView = isMobile && enrolled && !showFallbackForm;

  return (
    <AuthShell mode="login">
      {isFaceIdOnlyView ? (
        <div className="flex flex-col items-center gap-5 py-2 text-center">
          <span className="w-16 h-16 rounded-2xl bg-lima/15 border border-lima/35 text-accent-text flex items-center justify-center shadow-sm">
            <ScanFace size={32} strokeWidth={1.8} />
          </span>

          <div className="flex flex-col gap-1">
            <h1 className="font-display text-xl font-bold tracking-tight text-foreground">
              Bem-vindo de volta
            </h1>
            <p className="text-sm text-muted">
              Toque abaixo para entrar com sua biometria
            </p>
          </div>

          <div className="w-full pt-1">
            <PasskeyLoginButton variant="hero" />
          </div>

          <button
            type="button"
            onClick={() => setShowFallbackForm(true)}
            className="text-xs font-medium text-muted hover:text-foreground underline decoration-line underline-offset-4 transition-colors cursor-pointer py-1"
          >
            Usar e-mail ou Google
          </button>
        </div>
      ) : (
        <>
          <PasskeyLoginButton variant="compact" />
          <SignIn
            routing="path"
            path="/login"
            signUpUrl="/sign-up"
            fallbackRedirectUrl="/"
            appearance={clerkAppearance}
            fallback={<AuthFormFallback />}
          />
        </>
      )}
    </AuthShell>
  );
}
