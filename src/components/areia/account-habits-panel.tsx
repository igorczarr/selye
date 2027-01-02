"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { HeartPulse, Sparkles } from "lucide-react";
import {
  getAccountSettingsSnapshot,
  updateAccountSettingsAction,
} from "@/actions/areia-settings";
import { addStarterHealthyHabitsPack } from "@/actions/habits";
import type { HealthyHabitsSnapshot } from "@/core/habits/healthy-habits-catalog";
import type { SelyeVitalitySnapshot } from "@/core/areia/health-vitality";
import { HealthyHabitsManager } from "@/components/profile/healthy-habits-manager";

const TIER_STYLES = {
  alta: "bg-lima text-grafite",
  estavel: "bg-foreground/10 text-foreground",
  atencao_recuperacao: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
} as const;

const TIER_LABELS = {
  alta: "Alta",
  estavel: "Estável",
  atencao_recuperacao: "Recuperação",
} as const;

export function AccountHabitsPanel() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [snapshot, setSnapshot] = useState<HealthyHabitsSnapshot | null>(null);
  const [vitality, setVitality] = useState<SelyeVitalitySnapshot | null>(null);
  const [trackerEnabled, setTrackerEnabled] = useState(false);
  const [showOnHome, setShowOnHome] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = () => {
    return getAccountSettingsSnapshot().then((settings) => {
      setSnapshot(settings.healthyHabits);
      setVitality(settings.vitality);
      setTrackerEnabled(settings.habitTrackerEnabled);
      setShowOnHome(settings.showDailyHabitsOnHome);
    });
  };

  useEffect(() => {
    let active = true;
    getAccountSettingsSnapshot()
      .then((settings) => {
        if (!active) return;
        setSnapshot(settings.healthyHabits);
        setVitality(settings.vitality);
        setTrackerEnabled(settings.habitTrackerEnabled);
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

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleToggleTracker = () => {
    const next = !trackerEnabled;
    setTrackerEnabled(next);
    startTransition(async () => {
      await updateAccountSettingsAction({ habitTrackerEnabled: next });
      await loadData();
      flash(
        next
          ? "Tracker de Saúde & Hábitos ativado!"
          : "Tracker de Saúde & Hábitos pausado."
      );
      router.refresh();
    });
  };

  const handleToggleShowOnHome = () => {
    const next = !showOnHome;
    setShowOnHome(next);
    startTransition(async () => {
      await updateAccountSettingsAction({ showDailyHabitsOnHome: next });
      flash(next ? "Hábitos ativados na tela Hoje." : "Hábitos ocultados da tela Hoje.");
      router.refresh();
    });
  };

  const handleAddStarterPack = () => {
    startTransition(async () => {
      await addStarterHealthyHabitsPack();
      await updateAccountSettingsAction({ habitTrackerEnabled: true });
      await loadData();
      flash("6 pilares essenciais adicionados!");
      router.refresh();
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
      {/* Chave principal: Ativar Tracker de Saúde & Hábitos */}
      <div className="rounded-2xl border border-lima/45 bg-lima/[0.08] p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-lima text-grafite flex items-center justify-center shrink-0 mt-0.5">
            <HeartPulse size={15} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">
              Ativar Tracker de Saúde & Hábitos
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              Cruza seus 5 pilares diários com o check-in para gerar seu índice de vitalidade.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={isPending}
          aria-pressed={trackerEnabled}
          onClick={handleToggleTracker}
          className={`h-8 px-3.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-colors disabled:opacity-60 ${
            trackerEnabled ? "bg-lima text-grafite" : "border border-line bg-surface text-muted"
          }`}
        >
          {trackerEnabled ? "Ativo" : "Ativar"}
        </button>
      </div>

      {/* Pack inicial em 1 clique quando ainda não há hábitos */}
      {snapshot.totalActiveCount === 0 && (
        <div className="rounded-2xl border border-line bg-surface p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">Comece rápido</p>
            <p className="text-[11px] text-muted mt-0.5">
              Adicione hidratação, luz matinal, sono, nutrição, mobilidade e respiração.
            </p>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={handleAddStarterPack}
            className="h-8 px-3 rounded-full bg-foreground text-background text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Sparkles size={12} />
            <span>Ativar 6 pilares</span>
          </button>
        </div>
      )}

      {/* Índice de Vitalidade & Recuperação (0-100) */}
      {trackerEnabled && vitality && (
        <section className="rounded-2xl border border-line bg-noite text-osso p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-lima">
                  Saúde & Vitalidade
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${TIER_STYLES[vitality.tier]}`}>
                  {TIER_LABELS[vitality.tier]}
                </span>
              </div>
              <p className="text-sm font-bold text-white mt-1">{vitality.headlinePt}</p>
              <p className="text-[11px] text-nevoa mt-0.5 leading-relaxed">
                {vitality.summaryPt}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="t-data text-3xl font-bold text-lima leading-none block">
                {vitality.score}
              </span>
              <span className="text-[10px] text-nevoa">/100</span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {vitality.pillars.map((pillar) => (
              <div key={pillar.code} className="flex flex-col gap-1">
                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-lima transition-all duration-300"
                    style={{ width: `${pillar.activeCount > 0 ? Math.max(8, pillar.score) : 0}%` }}
                  />
                </div>
                <span className="text-[9px] text-nevoa truncate text-center">
                  {pillar.shortLabelPt}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-nevoa/80">
            Indicador de bem-estar e prontidão · não substitui avaliação médica.
          </p>
        </section>
      )}

      {/* Sub-opção: exibir checklist de hábitos em Hoje */}
      <div className="rounded-2xl border border-line bg-surface p-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground">
            Mostrar lista de hábitos na tela Hoje
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            Opcional · ative quando quiser marcar seus hábitos direto na Home.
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
