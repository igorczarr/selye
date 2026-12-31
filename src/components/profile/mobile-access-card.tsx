"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { markPasskeyEnrolled } from "@/lib/passkey-client-flag";
import {
  ScanFace,
  Fingerprint,
  Trash2,
  Plus,
  Loader2,
  Smartphone,
} from "lucide-react";

interface PasskeyItem {
  id: string;
  deviceName: string;
  createdAt: string;
  lastUsedAt: string | null;
}

const emptySubscribe = () => () => {};
const getPasskeySupported = () =>
  typeof window !== "undefined" && Boolean(window.PublicKeyCredential);
const getIsStandalone = () =>
  typeof window !== "undefined" &&
  (Boolean(window.matchMedia?.("(display-mode: standalone)").matches) ||
    Boolean((navigator as { standalone?: boolean }).standalone));
const getIsIos = () =>
  typeof window !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent);

export function MobileAccessCard() {
  const supported = useSyncExternalStore(emptySubscribe, getPasskeySupported, () => true);
  const isStandalone = useSyncExternalStore(emptySubscribe, getIsStandalone, () => true);
  const isIos = useSyncExternalStore(emptySubscribe, getIsIos, () => false);
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const loadPasskeys = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/passkey");
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data.passkeys) ? data.passkeys : [];
      setPasskeys(list);
      markPasskeyEnrolled(list.length > 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPasskeys();
  }, [loadPasskeys]);

  const handleRegister = async () => {
    setFeedback(null);
    setBusy(true);

    try {
      const optionsRes = await fetch("/api/auth/passkey/register/options", {
        method: "POST",
      });
      const options = await optionsRes.json();
      if (!optionsRes.ok) {
        setFeedback({
          kind: "error",
          text: options?.error || "Não foi possível preparar a biometria.",
        });
        return;
      }

      const registration = await startRegistration({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registration),
      });
      const verified = await verifyRes.json();

      if (!verifyRes.ok) {
        setFeedback({
          kind: "error",
          text: verified?.error || "Falha ao ativar biometria.",
        });
        return;
      }

      markPasskeyEnrolled(true);
      setFeedback({
        kind: "ok",
        text: "Face ID / Digital ativado neste aparelho.",
      });
      await loadPasskeys();
    } catch (err: unknown) {
      const name =
        typeof err === "object" && err !== null && "name" in err
          ? String((err as { name?: string }).name)
          : "";
      if (name === "NotAllowedError" || name === "AbortError") {
        setFeedback(null);
      } else {
        setFeedback({
          kind: "error",
          text: "Não foi possível cadastrar neste aparelho. Tente novamente.",
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (id: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/passkey", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setPasskeys((prev) => {
          const next = prev.filter((item) => item.id !== id);
          markPasskeyEnrolled(next.length > 0);
          return next;
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
            <ScanFace size={20} />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground leading-tight">
              Face ID / Digital
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Entre direto com um toque
            </p>
          </div>
        </div>
      </div>

      {!supported ? (
        <p className="text-xs text-muted">
          Este navegador não suporta acesso biométrico.
        </p>
      ) : (
        <button
          type="button"
          onClick={handleRegister}
          disabled={busy}
          className="btn btn-primary min-h-11 w-full rounded-full text-sm font-semibold active:scale-[0.98]"
        >
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          <span>Ativar neste aparelho</span>
        </button>
      )}

      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={`text-xs font-medium ${
            feedback.kind === "error" ? "text-red-500" : "text-accent-text"
          }`}
        >
          {feedback.text}
        </p>
      )}

      {!loading && passkeys.length > 0 && (
        <div className="flex flex-col gap-2 pt-1 border-t border-line">
          {passkeys.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-foreground/[0.03] border border-line"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Fingerprint size={15} className="text-accent-text shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {item.deviceName}
                  </p>
                  <p className="text-[11px] text-muted">
                    Adicionado em{" "}
                    {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                disabled={busy}
                aria-label={`Remover ${item.deviceName}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {!isStandalone && (
        <div className="flex items-center gap-2 text-[11px] text-muted pt-2 border-t border-line/70">
          <Smartphone size={14} className="shrink-0 text-accent-text" />
          <span>
            {isIos
              ? "Toque em Compartilhar e depois em Adicionar à Tela de Início."
              : "No menu do navegador, toque em Adicionar à tela inicial."}
          </span>
        </div>
      )}
    </section>
  );
}
