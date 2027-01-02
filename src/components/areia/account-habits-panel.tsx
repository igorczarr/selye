"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  getAccountSettingsSnapshot,
  updateAccountSettingsAction,
} from "@/actions/areia-settings";
import type { HealthyHabitsSnapshot } from "@/core/habits/healthy-habits-catalog";
import { HealthyHabitsManager } from "@/components/profile/healthy-habits-manager";

export function AccountHabitsPanel() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [snapshot, setSnapshot] = useState<HealthyHabitsSnapshot | null>(null);
  const [showOnHome, setShowOnHome] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAccountSettingsSnapshot()
      .then((settings) => {
        if (!active) return;
        setSnapshot(settings.healthyHabits);
        setShowOnHome(settings.showDailyHabitsOnHome);
      })
      .catch((err: unknown) => {
        if (active) {
          setFeedback(
            err instanceof Error
              ? "Não foi possível carregar seus hábitos."
              : "Erro ao carregar hábitos."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleShowOnHome = () => {
    const next = !showOnHome;
    setShowOnHome(next);
    startTransition(async () => {
      await updateAccountSettingsAction({ showDailyHabitsOnHome: next });
      setFeedback(next ? "Hábitos ativados na tela Hoje." : "Hábitos ocultados da tela Hoje.");
      router.refresh();
      setTimeout(() => setFeedback(null), 2400);
    });
  };

  if (!snapshot) {
    return (
      <div className="flex flex-col gap-3 py-2">
        {feedback && <p className="text-xs text-muted">{feedback}</p>}
        <div className="skeleton h-16 w-full rounded-2xl" />
        <div className="skeleton h-32 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-1 text-foreground">
      <div className="rounded-2xl border border-line bg-surface p-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground">
            Mostrar lista de hábitos na tela Hoje
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            Opcional · ative quando quiser ver e marcar seus hábitos na Home.
          </p>
        </div>
        <button
          type="button"
          disabled={isPending}
          aria-pressed={showOnHome}
          onClick={handleToggleShowOnHome}
          className={`h-8 px-3.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-colors disabled:opacity-60 ${
            showOnHome ? "bg-lima text-grafite" : "border border-line bg-background text-muted"
          }`}
        >
          {showOnHome ? "Ativo" : "Oculto"}
        </button>
      </div>

      {feedback && (
        <p className="rounded-xl border border-lima/45 bg-lima/10 px-3 py-2 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      <HealthyHabitsManager
        snapshot={snapshot}
        compactTitle="Selecionar e configurar hábitos"
      />
    </div>
  );
}
