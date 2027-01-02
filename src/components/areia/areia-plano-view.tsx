"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Dumbbell, Pencil, Plus, SlidersHorizontal, Trophy } from "lucide-react";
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
  const [tab, setTab] = useState<"plano" | "fichas">("plano");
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
  const metaTitle = data.championship?.eventTitle?.trim() || "";

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="t-h1">Seu plano</h1>
          {metaTitle && (
            <p className="text-sm text-muted mt-0.5 truncate">para {metaTitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="h-10 px-3.5 rounded-full border border-line bg-surface text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <SlidersHorizontal size={13} />
          <span>Personalizar</span>
        </button>
      </header>

      <div className="grid grid-cols-2 p-1 rounded-full bg-surface border border-line gap-1">
        {(
          [
            { id: "plano", label: "Meu plano" },
            { id: "fichas", label: `Minhas fichas (${data.userRoutines.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-10 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              tab === item.id ? "bg-lima text-grafite" : "text-muted hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "plano" && (
        <>
          <section className="rounded-3xl p-5 bg-noite text-osso border border-white/10 shadow-[var(--shadow-md)] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-lima inline-flex items-center gap-1.5">
                  <Trophy size={14} />
                  {data.roadmap.currentPhase.labelPt}
                </span>
                <p className="text-sm text-nevoa mt-1">{data.roadmap.currentPhase.focusPt}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="t-data text-3xl sm:text-4xl font-bold text-white leading-none block">
                  {days > 0 ? `${days}` : days === 0 ? "0" : "+"}
                </span>
                <span className="text-[11px] text-nevoa">
                  {days > 0 ? "dias" : days === 0 ? "é hoje" : "concluído"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-osso">{levelLabel}</span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-osso">{focusLabel}</span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-osso t-data">
                {data.championship?.sessionDurationMin ?? 30} min/sessão
              </span>
              {data.championship?.targetJumpCm && (
                <span className="px-2.5 py-1 rounded-full bg-lima/20 text-[11px] font-bold text-lima t-data">
                  Meta salto: {data.championship.targetJumpCm} cm
                </span>
              )}
            </div>

            {data.championship?.customNotes && (
              <p className="text-xs text-nevoa border-t border-white/10 pt-2.5">
                {data.championship.customNotes}
              </p>
            )}
          </section>

          {data.roadmap.shortNoticeMessagePt && (
            <p className="rounded-2xl border border-lima/40 bg-lima/10 px-4 py-3 text-xs font-medium text-foreground">
              {data.roadmap.shortNoticeMessagePt}
            </p>
          )}

          <section className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="t-h3">Semana personalizada</h2>
              <span className="text-[11px] text-muted">Toque no dia para editar</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {data.weekSchedule.map((day) => {
                const isToday = day.jsDay === data.todayJsDay;
                return (
                  <button
                    key={day.jsDay}
                    type="button"
                    onClick={() => setEditingDay(day)}
                    className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:border-lima ${
                      isToday ? "border-lima bg-lima/10" : "border-line bg-surface"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-10 text-xs font-bold t-data shrink-0 ${isToday ? "text-accent-text" : "text-muted"}`}>
                        {day.shortLabelPt}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {day.slotLabelPt}
                          {day.isCtDay && day.isPhysicalDay ? " + CT" : ""}
                        </p>
                        {day.linkedRoutineTitle && (
                          <p className="text-[11px] text-accent-text truncate">
                            Ficha vinculada: {day.linkedRoutineTitle}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="t-data text-xs text-muted">
                        {day.durationMinutes > 0 ? `${day.durationMinutes}m` : "Livre"}
                      </span>
                      <Pencil size={13} className="text-muted" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays size={16} className="text-accent-text" />
              <h2 className="t-h3">Caminho até o campeonato</h2>
            </div>
            <div className="flex flex-col gap-2">
              {data.roadmap.phases.map((phase) => {
                const active = phase.code === data.roadmap.currentPhase.code;
                return (
                  <div
                    key={phase.code}
                    className={`rounded-2xl border px-4 py-3 flex items-start justify-between gap-3 ${
                      active ? "border-lima bg-lima/12" : "border-line bg-foreground/[0.015]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{phase.labelPt}</span>
                        {active && (
                          <span className="px-2 py-0.5 rounded-full bg-lima text-grafite text-[10px] font-bold uppercase">
                            Agora
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5">{phase.focusPt}</p>
                    </div>
                    <span className="t-data text-[11px] text-muted shrink-0 pt-0.5">{phase.windowLabelPt}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-muted pt-1">{data.roadmap.coachReviewDisclaimer}</p>
          </section>
        </>
      )}

      {tab === "fichas" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Use suas fichas completas no treino de hoje.</span>
            <Link href="/treinos/novo" className="btn btn-primary h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1">
              <Plus size={14} />
              <span>Nova ficha</span>
            </Link>
          </div>

          {data.userRoutines.length === 0 ? (
            <section className="card p-6 text-center flex flex-col items-center gap-3">
              <Dumbbell size={24} className="text-muted" />
              <p className="text-sm text-muted">Você ainda não criou nenhuma ficha de treino.</p>
              <Link href="/treinos/novo" className="btn btn-primary h-10 px-5 rounded-full text-xs font-bold">
                Criar minha primeira ficha
              </Link>
            </section>
          ) : (
            data.userRoutines.map((r) => {
              const linkedDays = data.weekSchedule
                .filter((d) => d.linkedRoutineId === r.id)
                .map((d) => d.shortLabelPt);
              return (
                <div key={r.id} className="card p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{r.title}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {r.exerciseCount} exercícios
                      {linkedDays.length > 0 ? ` · ${linkedDays.join(", ")}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/treinos/${r.id}/editar`} className="h-9 px-3 rounded-full border border-line text-xs font-semibold text-foreground inline-flex items-center">
                      Editar
                    </Link>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleStartRoutine(r.title, r.id)}
                      className="h-9 px-3.5 rounded-full bg-lima text-grafite text-xs font-bold inline-flex items-center cursor-pointer disabled:opacity-60"
                    >
                      Treinar
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Sheet: Personalizar plano do atleta */}
      <MobileBottomSheet open={editOpen} onClose={() => setEditOpen(false)} title="Personalizar seu plano" accent="lima">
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

          <textarea value={customNotes} onChange={(e) => setCustomNotes(e.target.value)} rows={2} placeholder="Observações do ciclo (ex.: foco em defesa, recuperação do torneio anterior...)" className="p-3 rounded-xl border border-line bg-background text-base text-foreground resize-none" />

          <button type="button" onClick={handleSave} disabled={isPending} className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full">
            {isPending ? "Salvando..." : "Salvar personalização"}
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
