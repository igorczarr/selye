"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell, Pencil, Play, Plus, SlidersHorizontal, Trophy } from "lucide-react";
import { saveAreiaChampionship } from "@/actions/areia-plan";
import { startWorkout } from "@/actions/workout";
import type { AreiaHomeAndPlanSnapshot } from "@/actions/areia-types";
import {
  ATHLETE_LEVEL_LABELS,
  PLAN_FOCUS_LABELS,
  type AthleteLevelCode,
  type ChampionshipPriority,
  type PlanFocusCode,
  type SessionDurationOption,
} from "@/core/areia/types";
import type { AreiaWeekDayPlan } from "@/core/areia/championship-planner";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import { PlanDayEditorSheet } from "@/components/areia/plan-day-editor-sheet";

export function AreiaPlanoView({ data }: { data: AreiaHomeAndPlanSnapshot }) {
  const router = useRouter();
  const [selectedJsDay, setSelectedJsDay] = useState<number>(data.todayJsDay);
  const [editOpen, setEditOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<AreiaWeekDayPlan | null>(null);
  const [isPending, startTransition] = useTransition();

  const [eventTitle, setEventTitle] = useState(data.championship?.eventTitle ?? "Próximo campeonato");
  const [targetDate, setTargetDate] = useState(data.championship?.targetDate ?? data.todayStr);
  const [priority, setPriority] = useState<ChampionshipPriority>(data.championship?.priority ?? "principal");
  const [athleteLevel, setAthleteLevel] = useState<AthleteLevelCode>(data.championship?.athleteLevel ?? "intermediario");
  const [focus, setFocus] = useState<PlanFocusCode>(data.championship?.focus ?? "equilibrado");
  const [sessionDurationMin, setSessionDurationMin] = useState<SessionDurationOption>(
    data.championship?.sessionDurationMin ?? 30
  );
  const [targetJumpCm, setTargetJumpCm] = useState<string>(
    data.championship?.targetJumpCm ? String(data.championship.targetJumpCm) : ""
  );
  const [customNotes, setCustomNotes] = useState<string>(data.championship?.customNotes ?? "");

  const handleSave = () => {
    const parsedJump = Number(targetJumpCm.replace(",", "."));
    startTransition(async () => {
      await saveAreiaChampionship({
        sandSport: data.sandSport,
        sandSports: data.sandSports,
        eventTitle,
        targetDate,
        priority,
        ctDays: data.championship?.ctDays ?? [2, 4],
        physicalDays: data.championship?.physicalDays ?? [1, 3],
        athleteLevel,
        focus,
        sessionDurationMin,
        targetJumpCm: Number.isFinite(parsedJump) && parsedJump > 0 ? parsedJump : null,
        customNotes: customNotes.trim() || null,
      });
      setEditOpen(false);
      router.refresh();
    });
  };

  const handleStartRoutine = (title: string, routineId: string) => {
    startTransition(async () => {
      await startWorkout(title, routineId);
      router.push("/");
      router.refresh();
    });
  };

  const days = data.roadmap.daysUntil;
  const levelLabel = ATHLETE_LEVEL_LABELS[data.championship?.athleteLevel ?? "intermediario"];
  const focusLabel = PLAN_FOCUS_LABELS[data.championship?.focus ?? "equilibrado"];
  const metaTitle = data.championship?.eventTitle?.trim() || "Próximo campeonato";
  const selectedDay =
    data.weekSchedule.find((d) => d.jsDay === selectedJsDay) ?? data.weekSchedule[0] ?? null;

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="t-h1">Seu plano</h1>
          <p className="text-xs text-muted mt-0.5 truncate">
            {levelLabel} · {focusLabel} · {data.championship?.sessionDurationMin ?? 30} min/sessão
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="h-9 px-3.5 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <SlidersHorizontal size={13} />
          <span>Ajustar</span>
        </button>
      </header>

      {/* 1. Hero Featured Card unificando Meta + Contagem + Stepper das 4 fases */}
      <section className="rounded-3xl p-5 bg-noite text-osso border border-white/10 shadow-[var(--shadow-md)] flex flex-col gap-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_90%_10%,rgba(199,227,91,0.18),transparent_55%)] pointer-events-none"
        />

        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-lima inline-flex items-center gap-1.5">
              <Trophy size={12} />
              <span>{data.roadmap.currentPhase.labelPt}</span>
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1 truncate">
              {metaTitle}
            </h2>
            <p className="text-xs text-nevoa mt-1">{data.roadmap.currentPhase.focusPt}</p>
          </div>

          <div className="text-right shrink-0">
            <span className="t-data text-4xl font-bold text-lima leading-none block">
              {days > 0 ? `${days}` : days === 0 ? "0" : "+"}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-nevoa">
              {days > 0 ? "dias" : days === 0 ? "hoje" : "pós"}
            </span>
          </div>
        </div>

        {/* Barra horizontal compacta das 4 fases (sem os 4 cards prolixos) */}
        <div className="relative z-10 grid grid-cols-4 gap-2 pt-1">
          {data.roadmap.phases.map((phase) => {
            const active = phase.code === data.roadmap.currentPhase.code;
            return (
              <div key={phase.code} className="flex flex-col gap-1.5 min-w-0">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    active ? "bg-lima" : "bg-white/15"
                  }`}
                />
                <span
                  className={`text-[10px] font-bold truncate ${
                    active ? "text-lima" : "text-nevoa"
                  }`}
                >
                  {phase.labelPt}
                </span>
                <span className="text-[9px] text-nevoa/75 t-data truncate">
                  {phase.windowLabelPt}
                </span>
              </div>
            );
          })}
        </div>

        {(data.championship?.targetJumpCm || data.championship?.customNotes) && (
          <div className="relative z-10 flex items-center gap-2 flex-wrap border-t border-white/10 pt-2.5 text-[11px] text-nevoa">
            {data.championship?.targetJumpCm && (
              <span className="px-2.5 py-0.5 rounded-full bg-lima/20 font-bold text-lima t-data">
                Meta salto: {data.championship.targetJumpCm} cm
              </span>
            )}
            {data.championship?.customNotes && (
              <span className="truncate">{data.championship.customNotes}</span>
            )}
          </div>
        )}
      </section>

      {data.roadmap.shortNoticeMessagePt && (
        <p className="rounded-2xl border border-lima/40 bg-lima/10 px-4 py-2.5 text-xs font-medium text-foreground">
          {data.roadmap.shortNoticeMessagePt}
        </p>
      )}

      {/* 2. Seletor horizontal Seg–Dom + 1 Card Focado do Dia */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-sm font-bold text-foreground">Semana</h2>
          <span className="text-[11px] text-muted">Toque no dia para ver ou editar</span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {data.weekSchedule.map((day) => {
            const isSelected = day.jsDay === selectedJsDay;
            const isToday = day.jsDay === data.todayJsDay;
            const hasActivity = day.isCtDay || day.isPhysicalDay || Boolean(day.linkedRoutineId);
            return (
              <button
                key={day.jsDay}
                type="button"
                onClick={() => setSelectedJsDay(day.jsDay)}
                className={`rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1 border cursor-pointer transition-all ${
                  isSelected
                    ? "bg-lima text-grafite border-lima shadow-sm font-bold"
                    : isToday
                      ? "bg-surface border-lima/60 text-foreground"
                      : "bg-surface border-line text-muted hover:text-foreground"
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-tight">
                  {day.shortLabelPt.slice(0, 3)}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasActivity
                      ? isSelected
                        ? "bg-grafite"
                        : "bg-lima"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {selectedDay && (
          <div className="rounded-3xl border border-line bg-surface p-4 flex items-center justify-between gap-3 shadow-[var(--shadow-sm)]">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent-text">
                  {selectedDay.shortLabelPt}
                  {selectedDay.jsDay === data.todayJsDay ? " · Hoje" : ""}
                </span>
                <span className="text-[10px] text-muted t-data">
                  {selectedDay.durationMinutes > 0 ? `${selectedDay.durationMinutes} min` : "Livre"}
                </span>
              </div>
              <p className="text-base font-bold text-foreground mt-0.5 truncate">
                {selectedDay.slotLabelPt}
                {selectedDay.isCtDay && selectedDay.isPhysicalDay ? " + CT" : ""}
              </p>
              {selectedDay.linkedRoutineTitle && (
                <p className="text-xs text-muted mt-0.5 truncate">
                  Ficha: {selectedDay.linkedRoutineTitle}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditingDay(selectedDay)}
                className="h-9 px-3 rounded-full border border-line bg-background hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil size={12} />
                <span>Editar</span>
              </button>
              {selectedDay.linkedRoutineId && selectedDay.linkedRoutineTitle && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    handleStartRoutine(selectedDay.linkedRoutineTitle!, selectedDay.linkedRoutineId!)
                  }
                  className="h-9 px-3.5 rounded-full bg-lima text-grafite text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Play size={11} />
                  <span>Treinar</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. Vitrine Editorial Minhas Fichas na mesma página */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-sm font-bold text-foreground">
            Minhas fichas ({data.userRoutines.length})
          </h2>
          <Link
            href="/treinos/novo"
            className="h-8 px-3 rounded-full bg-foreground text-background text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus size={13} />
            <span>Nova ficha</span>
          </Link>
        </div>

        {data.userRoutines.length === 0 ? (
          <div className="rounded-3xl border border-line bg-surface p-5 text-center flex flex-col items-center gap-2.5">
            <Dumbbell size={20} className="text-muted" />
            <p className="text-xs text-muted">Crie sua primeira ficha para vincular aos dias da semana.</p>
            <Link href="/treinos/novo" className="btn btn-primary h-9 px-4 rounded-full text-xs font-bold">
              Criar ficha
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {data.userRoutines.map((r) => {
              const linkedDays = data.weekSchedule
                .filter((d) => d.linkedRoutineId === r.id)
                .map((d) => d.shortLabelPt.slice(0, 3));
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-line bg-surface p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{r.title}</p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {r.exerciseCount} exercícios
                      {linkedDays.length > 0 ? ` · ${linkedDays.join(", ")}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/treinos/${r.id}/editar`}
                      className="h-8 px-3 rounded-full border border-line text-[11px] font-semibold text-foreground inline-flex items-center hover:border-lima"
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleStartRoutine(r.title, r.id)}
                      className="h-8 px-3.5 rounded-full bg-lima text-grafite text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Play size={10} />
                      <span>Treinar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-[11px] text-muted text-center px-2">
        {data.roadmap.coachReviewDisclaimer}
      </p>

      {/* Sheet: Personalizar plano */}
      <MobileBottomSheet open={editOpen} onClose={() => setEditOpen(false)} title="Ajustar seu plano" accent="lima">
        <div className="p-4 flex flex-col gap-3.5">
          <input type="text" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Nome do campeonato" className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground" />
          <div className="grid grid-cols-2 gap-2">
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="h-11 px-3 rounded-xl border border-line bg-background text-base text-foreground t-data" />
            <div className="grid grid-cols-2 gap-1">
              {(["principal", "preparatorio"] as const).map((p) => (
                <button key={p} type="button" onClick={() => setPriority(p)} className={`rounded-xl border text-[11px] font-bold cursor-pointer ${priority === p ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-muted"}`}>
                  {p === "principal" ? "Princ." : "Prep."}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted">Seu nível</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(["iniciante", "intermediario", "avancado", "competitivo"] as const).map((lvl) => (
                <button key={lvl} type="button" onClick={() => setAthleteLevel(lvl)} className={`min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer ${athleteLevel === lvl ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"}`}>
                  {ATHLETE_LEVEL_LABELS[lvl]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted">Foco do ciclo</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(["equilibrado", "salto_explosao", "forca_prevencao", "resistencia_torneio"] as const).map((fc) => (
                <button key={fc} type="button" onClick={() => setFocus(fc)} className={`min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer ${focus === fc ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-foreground"}`}>
                  {PLAN_FOCUS_LABELS[fc]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">Duração</span>
              <div className="grid grid-cols-4 gap-1">
                {([20, 30, 45, 60] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setSessionDurationMin(m)} className={`min-h-[38px] rounded-lg border t-data text-[11px] font-bold cursor-pointer ${sessionDurationMin === m ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-muted"}`}>
                    {m}m
                  </button>
                ))}
              </div>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">Meta salto (cm)</span>
              <input type="number" inputMode="decimal" value={targetJumpCm} onChange={(e) => setTargetJumpCm(e.target.value)} placeholder="Ex.: 55" className="h-[38px] px-3 rounded-lg border border-line bg-background text-base text-foreground t-data" />
            </label>
          </div>

          <textarea value={customNotes} onChange={(e) => setCustomNotes(e.target.value)} rows={2} placeholder="Observações do ciclo..." className="p-3 rounded-xl border border-line bg-background text-base text-foreground resize-none" />

          <button type="button" onClick={handleSave} disabled={isPending} className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full">
            {isPending ? "Salvando..." : "Salvar ajustes"}
          </button>
        </div>
      </MobileBottomSheet>

      {editingDay && (
        <PlanDayEditorSheet
          key={editingDay.jsDay}
          open={Boolean(editingDay)}
          onClose={() => setEditingDay(null)}
          jsDay={editingDay.jsDay}
          dayLabel={editingDay.shortLabelPt}
          initialIsCt={editingDay.isCtDay}
          initialIsPhysical={editingDay.isPhysicalDay}
          initialRoutineId={editingDay.linkedRoutineId}
          initialCustomLabel={editingDay.customLabel}
          routines={data.userRoutines}
        />
      )}
    </div>
  );
}
