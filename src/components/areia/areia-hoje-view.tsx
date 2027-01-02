"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Flame,
  Play,
  Trophy,
  Users,
} from "lucide-react";
import { startWorkout } from "@/actions/workout";
import { completeAreiaTodayWorkout } from "@/actions/areia-plan";
import { togglePlanChecklistExercise } from "@/actions/areia-checkin";
import { sendPartnerNudgeAction } from "@/actions/areia-notifications";
import { createOrGetDuplaInvite } from "@/actions/areia-dupla";
import type { AreiaHomeAndPlanSnapshot } from "@/actions/areia-types";
import type { PartnerNudgeCode } from "@/core/areia/sand-notifications";
import { PARTNER_NUDGE_PRESETS } from "@/core/areia/sand-notifications";
import type { HealthyHabitsSnapshot } from "@/core/habits/healthy-habits-catalog";
import { DailyHabitsWidget } from "@/components/home/daily-habits-widget";
import {
  WorkoutRunner,
  type RoutineCardData,
  type TodayCompletedSessionSummary,
} from "@/components/workout/workout-runner";
import { ProntoProGameCheckinCard } from "@/components/areia/pronto-pro-game-checkin";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

const NUDGE_CODES: PartnerNudgeCode[] = ["paguei_o_meu", "bora_quadra", "desafia_salto"];

export function AreiaHojeView({
  data,
  activeSession,
  activeSessionExercises,
  todayCompletedSessions,
  routines,
  healthyHabits,
}: {
  data: AreiaHomeAndPlanSnapshot;
  activeSession: unknown;
  activeSessionExercises: {
    id: string;
    sessionExerciseId?: string;
    namePt: string;
    nameEn?: string | null;
    secondaryMuscles?: string[] | null;
    sets?: {
      id: string;
      setNumber: number;
      setType: string;
      weightKg: number | null;
      reps: number | null;
      isCompleted: boolean;
    }[];
  }[];
  todayCompletedSessions: TodayCompletedSessionSummary[];
  routines: RoutineCardData[];
  healthyHabits: HealthyHabitsSnapshot;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [quickFinishOpen, setQuickFinishOpen] = useState(false);
  const [isRhythmExpanded, setIsRhythmExpanded] = useState(true);
  const [rpe, setRpe] = useState(7);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [pingSent, setPingSent] = useState<string | null>(null);
  const [optimisticDone, setOptimisticDone] = useState<Record<string, boolean>>({});

  const firstName = data.userName.trim().split(/\s+/)[0] || "Atleta";
  const prescription = data.todayPrescription;
  const days = data.roadmap.daysUntil;
  const baseDoneSet = new Set(data.todayCompletedExerciseKeys);

  const isExerciseDone = (id: string) =>
    typeof optimisticDone[id] === "boolean" ? optimisticDone[id] : baseDoneSet.has(id);

  const doneCount = prescription.exercises.filter((ex) => isExerciseDone(ex.id)).length;
  const totalEx = prescription.exercises.length;
  const progressPct = totalEx > 0 ? Math.round((doneCount / totalEx) * 100) : 0;

  const handleToggleExercise = (id: string, title: string) => {
    const next = !isExerciseDone(id);
    setOptimisticDone((prev) => ({ ...prev, [id]: next }));
    startTransition(async () => {
      await togglePlanChecklistExercise({ exerciseKey: id, title });
      router.refresh();
    });
  };

  const handleCompleteQuick = () => {
    startTransition(async () => {
      await completeAreiaTodayWorkout({
        title: prescription.titlePt,
        durationMinutes: prescription.durationMinutes,
        rpe,
        adjustedByPain: prescription.adjustedByPain,
      });
      setQuickFinishOpen(false);
      router.refresh();
    });
  };

  const handleCopyDuplaInvite = () => {
    startTransition(async () => {
      const code = data.dupla.inviteCode ?? (await createOrGetDuplaInvite()).inviteCode;
      const url = `${window.location.origin}/turma?convite=${code}`;
      await navigator.clipboard.writeText(url).catch((err: unknown) => {
        return err instanceof Error ? err.message : "clipboard_unavailable";
      });
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2200);
      router.refresh();
    });
  };

  const handleNudgePartner = (code: PartnerNudgeCode) => {
    if (!data.dupla.partner) return;
    startTransition(async () => {
      await sendPartnerNudgeAction({
        targetUserId: data.dupla.partner!.partnerUserId,
        code,
      });
      setPingSent(PARTNER_NUDGE_PRESETS[code].shortLabelPt);
      setTimeout(() => setPingSent(null), 2400);
    });
  };

  const handleStartLinkedRoutine = () => {
    if (!data.todayLinkedRoutineId) return;
    startTransition(async () => {
      await startWorkout(prescription.titlePt, data.todayLinkedRoutineId!);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5 max-w-3xl mx-auto">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="t-h1">Bora, {firstName}</h1>
          <p className="text-xs text-muted mt-0.5">
            {data.championship
              ? `${data.championship.eventTitle} · ${data.roadmap.currentPhase.labelPt}`
              : "Marque seu campeonato para montar o caminho"}
          </p>
        </div>

        <Link
          href={data.championship ? "/plano" : "/onboarding"}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-lima/50 bg-lima/15 text-xs font-semibold text-foreground shrink-0"
        >
          <Trophy size={13} className="text-accent-text" />
          <span className="t-data">
            {data.championship ? (days > 0 ? `${days}d` : days === 0 ? "Hoje" : "Pós") : "Meta"}
          </span>
        </Link>
      </header>

      {!data.onboardingCompleted && (
        <Link href="/onboarding" className="card px-4 py-3 border-lima/50 bg-lima/10 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-foreground">Configurar esporte, campeonato e dupla</span>
          <ArrowRight size={16} className="text-accent-text shrink-0" />
        </Link>
      )}

      <ProntoProGameCheckinCard
        todayCheckin={data.todayCheckin}
        adjustmentReasonPt={prescription.adjustmentReasonPt}
      />

      {/* Widget principal: Checklist progressivo com botão de reduzir/expandir */}
      <section className="rounded-3xl p-4 sm:p-5 bg-noite text-osso border border-white/10 shadow-[var(--shadow-md)] flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-lima min-w-0">
            <Flame size={14} className="shrink-0" />
            <span className="truncate">{prescription.headlinePt}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs t-data text-nevoa">
              <Clock size={12} />
              {prescription.durationMinutes} min · {doneCount}/{totalEx}
            </span>
            <button
              type="button"
              onClick={() => setIsRhythmExpanded((prev) => !prev)}
              aria-expanded={isRhythmExpanded}
              aria-label={isRhythmExpanded ? "Reduzir checklist de hoje" : "Expandir checklist de hoje"}
              className="h-7 px-2.5 rounded-full border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-semibold text-osso inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{isRhythmExpanded ? "Reduzir" : "Expandir"}</span>
              {isRhythmExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-snug">
            {prescription.titlePt}
          </h2>
          {isRhythmExpanded && (
            <p className="text-xs sm:text-sm text-nevoa mt-0.5">{prescription.subtitlePt}</p>
          )}
        </div>

        {/* Barra de progresso do checklist */}
        <div className="w-full h-2 rounded-full bg-white/12 overflow-hidden">
          <div
            className="h-full rounded-full bg-lima transition-all duration-300"
            style={{ width: `${progressPct > 0 ? Math.max(6, progressPct) : 0}%` }}
          />
        </div>

        {isRhythmExpanded && (
          <>
            {/* Checklist progressivo clicável com dica e progressão clara */}
            <div className="flex flex-col gap-2">
              {prescription.exercises.map((ex) => {
                const done = isExerciseDone(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleToggleExercise(ex.id, ex.namePt)}
                    aria-pressed={done}
                    className={`w-full rounded-2xl border p-3 text-left flex items-start gap-3 transition-all cursor-pointer ${
                      done
                        ? "border-lima/45 bg-lima/12"
                        : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        done ? "bg-lima border-lima text-grafite" : "border-white/30 text-transparent"
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className={`text-sm font-semibold ${done ? "text-lima line-through" : "text-white"}`}>
                          {ex.namePt}
                        </span>
                        <span className="t-data text-[11px] text-nevoa shrink-0">
                          {ex.prescriptionPt}
                        </span>
                      </div>
                      <p className="text-[11px] text-nevoa mt-0.5">{ex.cuePt}</p>
                      <p className="text-[10px] text-lima/80 mt-0.5">{ex.progressionPt}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {prescription.professionalCareNotePt && (
              <p className="rounded-xl bg-white/8 border border-white/10 px-3 py-2 text-xs text-osso/90">
                {prescription.professionalCareNotePt}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              {data.trainedToday ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lima">
                  <Check size={14} strokeWidth={2.5} />
                  Atividade de hoje registrada
                </span>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setQuickFinishOpen(true)}
                    className="h-9 px-4 rounded-full bg-lima text-grafite text-xs font-bold cursor-pointer hover:brightness-105"
                  >
                    Fechar treino
                  </button>
                  {data.todayLinkedRoutineId && !activeSession && (
                    <button
                      type="button"
                      onClick={handleStartLinkedRoutine}
                      disabled={isPending}
                      className="h-9 px-3.5 rounded-full border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Play size={12} />
                      <span>Abrir ficha</span>
                    </button>
                  )}
                </div>
              )}
              <Link href="/plano" className="text-xs font-semibold text-nevoa hover:text-white">
                Personalizar plano →
              </Link>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-3 pt-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="t-h2">Treino e fichas</h2>
          <div className="flex items-center gap-2">
            <Link href="/treinos" className="text-xs font-semibold text-muted hover:text-foreground">
              Ver todas
            </Link>
            <Link href="/treinos/novo" className="btn btn-ghost h-9 px-3.5 rounded-full border border-line text-xs font-semibold">
              + Nova ficha
            </Link>
          </div>
        </div>

        <WorkoutRunner
          initialSession={activeSession}
          sessionExercises={activeSessionExercises}
          todayCompletedSessions={todayCompletedSessions}
          activeDaysInYear={data.consistency.activeDaysInYear}
          routines={routines}
        />
      </section>

      <DailyHabitsWidget snapshot={healthyHabits} />

      {/* Card da dupla com interação via push divertido */}
      <section className="card p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-full bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
              <Users size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Sua dupla</p>
              <p className="text-sm font-bold text-foreground truncate">
                {data.dupla.partner
                  ? `${data.dupla.partner.partnerFirstName} · ${data.dupla.partner.statusLabelPt}`
                  : "Convide seu parceiro de quadra"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!data.dupla.partner && (
              <button type="button" onClick={handleCopyDuplaInvite} disabled={isPending} className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full border border-line text-xs font-semibold text-foreground hover:bg-foreground/5 cursor-pointer">
                {inviteCopied ? <Check size={13} /> : <Copy size={13} />}
                <span>{inviteCopied ? "Copiado" : "Convidar"}</span>
              </button>
            )}
            <Link href="/turma" className="inline-flex items-center px-3 h-9 rounded-full bg-foreground/[0.05] hover:bg-foreground/[0.1] text-xs font-semibold text-foreground">
              Turma
            </Link>
          </div>
        </div>

        {data.dupla.partner && (
          <div className="flex items-center gap-2 flex-wrap">
            {NUDGE_CODES.map((code) => (
              <button key={code} type="button" onClick={() => handleNudgePartner(code)} disabled={isPending} className="h-9 px-3.5 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground cursor-pointer">
                {PARTNER_NUDGE_PRESETS[code].shortLabelPt}
              </button>
            ))}
            {pingSent && <span className="text-xs text-accent-text font-semibold ml-1">Push enviado: {pingSent}</span>}
          </div>
        )}
      </section>

      <MobileBottomSheet open={quickFinishOpen} onClose={() => setQuickFinishOpen(false)} title="Fechar treino de hoje" accent="lima">
        <div className="p-4 flex flex-col gap-4">
          <p className="text-sm text-muted">{prescription.titlePt}</p>
          <div className="grid grid-cols-4 gap-2">
            {[{ v: 4, label: "Leve" }, { v: 6, label: "Bom" }, { v: 8, label: "Forte" }, { v: 9, label: "Puxado" }].map((opt) => (
              <button key={opt.v} type="button" onClick={() => setRpe(opt.v)} className={`min-h-[48px] rounded-xl border text-xs font-bold cursor-pointer ${rpe === opt.v ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"}`}>
                {opt.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={handleCompleteQuick} disabled={isPending} className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full">
            {isPending ? "Salvando..." : "Fechar treino"}
          </button>
        </div>
      </MobileBottomSheet>
    </div>
  );
}
