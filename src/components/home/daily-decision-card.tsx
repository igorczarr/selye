"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitMorningCheckin } from "@/actions/workout";
import {
  calculateSubjectiveReadinessScore,
  type DailyDecisionResult,
  type MorningCheckinInput,
} from "@/core/performance/daily-decision";
import type { AdaptiveAthleteMLProfile } from "@/core/ml/adaptive-athlete-engine";
import { ModalPortal } from "@/components/ui/modal-portal";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import { useViewport } from "@/hooks/use-viewport";
import { Sun, Activity, Moon, Smile, X } from "lucide-react";

const DIMENSIONS: {
  key: keyof Pick<
    MorningCheckinInput,
    "sleepQuality" | "energyLevel" | "muscleFreshness" | "moodLevel"
  >;
  label: string;
  icon: typeof Moon;
}[] = [
  { key: "sleepQuality", label: "Sono", icon: Moon },
  { key: "energyLevel", label: "Energia", icon: Activity },
  { key: "muscleFreshness", label: "Corpo", icon: Sun },
  { key: "moodLevel", label: "Foco", icon: Smile },
];

export function DailyDecisionCard({
  decision,
  initialCheckin,
}: {
  decision: DailyDecisionResult;
  initialCheckin: MorningCheckinInput | null;
  adaptiveProfile?: AdaptiveAthleteMLProfile;
}) {
  const router = useRouter();
  const { isMobile } = useViewport();
  const [openCheckinModal, setOpenCheckinModal] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState<MorningCheckinInput>({
    sleepQuality: initialCheckin?.sleepQuality ?? 4,
    energyLevel: initialCheckin?.energyLevel ?? 4,
    muscleFreshness: initialCheckin?.muscleFreshness ?? 4,
    moodLevel: initialCheckin?.moodLevel ?? 4,
  });

  const livePreviewScore = calculateSubjectiveReadinessScore(form);
  const score = Math.max(0, Math.min(100, Math.round(decision.readinessScore)));

  const verdictLabel =
    decision.tier === "green_push"
      ? "Treine forte hoje"
      : decision.tier === "yellow_modulate"
        ? "Ritmo moderado hoje"
        : "Dia de recuperar";

  const toneClass =
    decision.tier === "green_push"
      ? "border-lima/45 bg-gradient-to-br from-[#121A17] via-[#16231E] to-[#111815]"
      : decision.tier === "yellow_modulate"
        ? "border-amber-400/35 bg-gradient-to-br from-[#181B15] via-[#20221A] to-[#141612]"
        : "border-red-400/35 bg-gradient-to-br from-[#1C1616] via-[#241A1A] to-[#181313]";

  const barColorClass =
    decision.tier === "green_push"
      ? "bg-lima"
      : decision.tier === "yellow_modulate"
        ? "bg-amber-400"
        : "bg-red-400";

  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      await submitMorningCheckin(form);
      setOpenCheckinModal(false);
      router.refresh();
    });
  };

  const checkinFormFields = (
    <>
      <div className="flex flex-col gap-2.5">
        {DIMENSIONS.map((dim) => {
          const Icon = dim.icon;
          const currentVal = form[dim.key];

          return (
            <div
              key={dim.key}
              className="rounded-2xl border border-line px-3.5 py-3 bg-foreground/[0.02] flex items-center justify-between gap-3"
            >
              <span className="text-sm font-semibold text-foreground inline-flex items-center gap-2 min-w-0">
                <Icon size={16} className="text-accent-text shrink-0" />
                <span>{dim.label}</span>
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = currentVal === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          [dim.key]: value,
                        }))
                      }
                      className={`h-10 w-10 sm:h-11 sm:w-11 rounded-xl border t-data text-sm font-bold transition-all duration-100 active:scale-95 cursor-pointer ${
                        active
                          ? "bg-lima text-grafite border-lima shadow-sm"
                          : "border-line bg-surface text-muted hover:text-foreground"
                      }`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="btn btn-primary h-12 w-full rounded-full text-sm font-semibold active:scale-[0.98]"
      >
        {isPending ? "Salvando..." : "Salvar"}
      </button>
    </>
  );

  return (
    <>
      <section
        aria-label="Energia de hoje"
        className={`rounded-2xl p-5 border text-white shadow-lg flex flex-col gap-4 transition-colors ${toneClass}`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
              Energia de hoje
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5 leading-snug">
              {verdictLabel}
            </h2>
          </div>

          <span className="t-data text-3xl sm:text-4xl font-bold text-white shrink-0">
            {score}%
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-white/12 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
            style={{ width: `${Math.max(6, score)}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => setOpenCheckinModal(true)}
          className="h-11 px-5 rounded-full bg-lima text-grafite text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-100 hover:brightness-105 active:scale-[0.98] cursor-pointer w-full sm:w-auto sm:self-start"
        >
          <Sun size={16} />
          <span>
            {decision.hasCheckinToday ? "Ajustar check-in" : "Fazer check-in"}
          </span>
        </button>
      </section>

      {isMobile ? (
        <MobileBottomSheet
          open={openCheckinModal}
          onClose={() => setOpenCheckinModal(false)}
          title="Como você acordou?"
          accent="lima"
          headerExtra={
            <span className="t-data px-2.5 py-1 rounded-lg bg-noite text-lima text-sm font-bold">
              {livePreviewScore}%
            </span>
          }
        >
          <form onSubmit={handleSaveCheckin} className="p-4 flex flex-col gap-4">
            {checkinFormFields}
          </form>
        </MobileBottomSheet>
      ) : (
        <ModalPortal
          open={openCheckinModal}
          onClose={() => setOpenCheckinModal(false)}
          ariaLabel="Check-in rápido"
          maxWidthClass="sm:max-w-md"
        >
          <form
            onSubmit={handleSaveCheckin}
            className="w-full bg-surface border border-line rounded-3xl shadow-2xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-foreground">
                Como você acordou?
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <span className="t-data px-2.5 py-1 rounded-lg bg-noite text-lima text-sm font-bold">
                  {livePreviewScore}%
                </span>
                <button
                  type="button"
                  onClick={() => setOpenCheckinModal(false)}
                  aria-label="Fechar"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-foreground hover:bg-foreground/5 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {checkinFormFields}
          </form>
        </ModalPortal>
      )}
    </>
  );
}
