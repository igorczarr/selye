"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Moon, Send, Loader2, Smartphone } from "lucide-react";

interface PushStatus {
  configured: boolean;
  publicKey: string | null;
  subscribed: boolean;
  enabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

const emptySubscribe = () => () => {};
const getPushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
const getNeedsHomeScreen = () => {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const standalone =
    Boolean(window.matchMedia?.("(display-mode: standalone)").matches) ||
    Boolean((navigator as { standalone?: boolean }).standalone === true);
  return isIos && !standalone;
};

export function PushNotificationsCard() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const supported = useSyncExternalStore(emptySubscribe, getPushSupported, () => true);
  const needsHomeScreen = useSyncExternalStore(emptySubscribe, getNeedsHomeScreen, () => false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    const res = await fetch("/api/push/subscribe");
    if (!res.ok) return;
    const data = (await res.json()) as PushStatus;
    setStatus(data);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/push/subscribe")
      .then((res) => (res.ok ? (res.json() as Promise<PushStatus>) : null))
      .then((data) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isActive = Boolean(status?.subscribed && status?.enabled);

  const handleToggle = async () => {
    setFeedback(null);
    if (!status) return;

    if (isActive) {
      setBusy(true);
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub?.endpoint }),
        });
        if (sub) await sub.unsubscribe().catch(() => {});
        setFeedback({ kind: "ok", text: "Notificações desativadas." });
        await loadStatus();
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!status.configured || !status.publicKey) {
      setFeedback({
        kind: "error",
        text: "Notificações indisponíveis neste servidor.",
      });
      return;
    }

    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setFeedback({
          kind: "error",
          text: "Permissão negada. Libere nos ajustes do celular.",
        });
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(status.publicKey),
        });
      }

      const json = subscription.toJSON();
      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });

      if (!saveRes.ok) {
        setFeedback({
          kind: "error",
          text: "Não foi possível salvar a assinatura.",
        });
        return;
      }

      setFeedback({ kind: "ok", text: "Avisos ativados neste aparelho." });
      await loadStatus();
    } catch {
      setFeedback({
        kind: "error",
        text: "Não foi possível ativar neste navegador.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          kind: "error",
          text: data?.error || "Não foi possível enviar o teste.",
        });
        return;
      }
      setFeedback({ kind: "ok", text: "Aviso de teste enviado." });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleQuiet = async () => {
    if (!status) return;
    const isQuietOn = status.quietStartHour !== status.quietEndHour;
    const nextStart = isQuietOn ? 0 : 22;
    const nextEnd = isQuietOn ? 0 : 7;

    setBusy(true);
    try {
      await fetch("/api/push/subscribe", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quietStartHour: nextStart,
          quietEndHour: nextEnd,
        }),
      });
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const quietOn = status
    ? status.quietStartHour !== status.quietEndHour
    : true;

  return (
    <section className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
            {isActive ? <Bell size={20} /> : <BellOff size={20} />}
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground leading-tight">
              Notificações
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Um aviso diário para check-in e treino
            </p>
          </div>
        </div>
      </div>

      {needsHomeScreen ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3 text-xs text-foreground">
          <Smartphone size={16} className="text-amber-500 dark:text-amber-300 shrink-0 mt-0.5" />
          <span>
            Toque em <strong>Compartilhar → Adicionar à Tela de Início</strong>,
            abra pelo novo ícone e volte aqui para ativar.
          </span>
        </div>
      ) : !supported ? (
        <p className="text-xs text-muted">
          Este navegador não suporta notificações push.
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={handleToggle}
            disabled={busy || !status}
            className={`btn min-h-11 flex-1 rounded-full text-sm font-semibold active:scale-[0.98] ${
              isActive ? "btn-ghost" : "btn-primary"
            }`}
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            <span>{isActive ? "Desativar avisos" : "Ativar avisos"}</span>
          </button>

          {isActive && (
            <button
              type="button"
              onClick={handleTest}
              disabled={busy}
              className="btn btn-ghost min-h-11 px-4 rounded-full text-sm font-semibold active:scale-[0.98]"
            >
              <Send size={15} />
              <span>Testar aviso</span>
            </button>
          )}
        </div>
      )}

      {isActive && (
        <button
          type="button"
          onClick={handleToggleQuiet}
          disabled={busy}
          aria-pressed={quietOn}
          className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-foreground/[0.03] border border-line text-left cursor-pointer hover:bg-foreground/[0.05] transition-colors"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Moon size={14} className="text-accent-text shrink-0" />
            <span>Silêncio noturno (22h–07h)</span>
          </span>
          <span
            className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              quietOn
                ? "bg-lima/25 text-accent-text"
                : "bg-foreground/10 text-muted"
            }`}
          >
            {quietOn ? "Ativo" : "Desligado"}
          </span>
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
    </section>
  );
}
