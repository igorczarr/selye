"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  WEEKDAYS_MONDAY_FIRST,
  getWeekdayLabelPt,
  jsDayToMondayIndex,
} from "@/lib/week";
import {
  estimateRoutineDurationMinutes,
  countTotalSets,
} from "@/lib/routine-metrics";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import {
  Play,
  Plus,
  Check,
  Pencil,
  Copy,
  Trash2,
  Dumbbell,
  ChevronRight,
} from "lucide-react";

export interface MobileRoutineItem {
  id: string;
  title: string;
  description: string | null;
  modalityCode: string;
  templates: {
    id: string;
    dayOfWeek: number | null;
    prescriptions: {
      id: string;
      exerciseId: string;
      exerciseNamePt: string;
      targetSets: number | null;
      targetReps: string | null;
      targetLoadKg: number | null;
      restSeconds: number | null;
    }[];
  }[];
}

interface MobileRoutinesViewProps {
  routines: MobileRoutineItem[];
  todayJsDay: number;
  isPending: boolean;
  startingId: string | null;
  findCompletedForRoutine: (title?: string | null) =>
    | { id: string; durationMinutes: number }
    | undefined;
  onStart: (routineId?: string, routineTitle?: string) => void;
  onDuplicate: (routineId: string) => void;
  onRequestDelete: (routine: { id: string; title: string }) => void;
}

export function MobileRoutinesView({
  routines,
  todayJsDay,
  isPending,
  startingId,
  findCompletedForRoutine,
  onStart,
  onDuplicate,
  onRequestDelete,
}: MobileRoutinesViewProps) {
  const [tab, setTab] = useState<"semana" | "todas">("semana");
  const [selectedDay, setSelectedDay] = useState<number | "all">(todayJsDay);
  const [detailRoutine, setDetailRoutine] = useState<MobileRoutineItem | null>(
    null
  );

  const orderedRoutines = useMemo(() => {
    return [...routines].sort((a, b) => {
      const da = a.templates?.[0]?.dayOfWeek;
      const db = b.templates?.[0]?.dayOfWeek;
      const ia = typeof da === "number" ? jsDayToMondayIndex(da) : 99;
      const ib = typeof db === "number" ? jsDayToMondayIndex(db) : 99;
      return ia - ib;
    });
  }, [routines]);

  const visibleRoutines = useMemo(() => {
    if (tab === "todas" || selectedDay === "all") return orderedRoutines;
    return orderedRoutines.filter(
      (r) => r.templates?.[0]?.dayOfWeek === selectedDay
    );
  }, [orderedRoutines, tab, selectedDay]);

  const activeDetailPrescs = detailRoutine?.templates?.[0]?.prescriptions || [];
  const activeDetailDone = detailRoutine
    ? findCompletedForRoutine(detailRoutine.title)
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      {/* Cabeçalho aberto (sem caixa envoltória) */}
      <header className="flex items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground leading-tight">
            Treinar
          </h1>
          <p className="text-xs text-muted mt-0.5 t-data">
            {routines.length}{" "}
            {routines.length === 1 ? "ficha ativa" : "fichas ativas"}
          </p>
        </div>

        <Link
          href="/treinos/novo"
          className="h-10 px-4 rounded-full bg-lima text-grafite text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform shrink-0"
        >
          <Plus size={15} strokeWidth={2.5} />
          <span>Nova</span>
        </Link>
      </header>

      {/* Abas Flush-Underline transparentes */}
      <nav
        aria-label="Filtro de fichas"
        className="flex items-center gap-6 border-b border-line -mt-1"
      >
        {(
          [
            { id: "semana", label: "Semana" },
            { id: "todas", label: `Todas (${routines.length})` },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`relative pb-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active ? "text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-gradient-to-r from-lima to-emerald-400"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Trilho horizontal de dias da semana */}
      {tab === "semana" && routines.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setSelectedDay("all")}
            className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer border ${
              selectedDay === "all"
                ? "bg-foreground text-background border-foreground"
                : "border-line bg-surface/60 text-muted"
            }`}
          >
            Todos
          </button>

          {WEEKDAYS_MONDAY_FIRST.map((day) => {
            const active = selectedDay === day.jsDay;
            const isToday = day.jsDay === todayJsDay;
            return (
              <button
                key={day.jsDay}
                type="button"
                onClick={() => setSelectedDay(day.jsDay)}
                className={`min-h-[36px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer border inline-flex items-center gap-1 ${
                  active
                    ? "bg-lima text-grafite border-lima"
                    : "border-line bg-surface/60 text-muted"
                }`}
              >
                <span>{day.shortPt}</span>
                {isToday && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      active ? "bg-grafite" : "bg-lima"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Estado vazio útil */}
      {routines.length === 0 ? (
        <section className="card p-6 flex flex-col items-center text-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-lima/20 text-accent-text flex items-center justify-center">
            <Dumbbell size={22} />
          </span>
          <h2 className="text-base font-bold text-foreground">
            Nenhuma ficha criada ainda
          </h2>
          <div className="flex flex-col w-full gap-2 pt-1">
            <Link
              href="/treinos/novo"
              className="btn btn-primary h-12 w-full rounded-full text-sm font-semibold"
            >
              Criar primeira ficha
            </Link>
            <button
              type="button"
              disabled={isPending}
              onClick={() => onStart()}
              className="btn btn-ghost h-11 w-full rounded-full text-sm font-semibold"
            >
              Iniciar treino livre
            </button>
          </div>
        </section>
      ) : visibleRoutines.length === 0 ? (
        <section className="card p-5 flex items-center justify-between gap-3">
          <span className="text-sm text-muted">
            Sem ficha para este dia.
          </span>
          <button
            type="button"
            onClick={() => setSelectedDay("all")}
            className="btn btn-ghost h-9 px-3.5 rounded-full text-xs font-semibold shrink-0"
          >
            Ver todas
          </button>
        </section>
      ) : (
        /* Lista 2-Row compacta com rail lateral semântico */
        <div className="card overflow-hidden divide-y divide-line">
          {visibleRoutines.map((routine) => {
            const tpl = routine.templates?.[0];
            const prescs = tpl?.prescriptions || [];
            const dayNum = tpl?.dayOfWeek;
            const dayShort =
              typeof dayNum === "number"
                ? getWeekdayLabelPt(dayNum, "short").toUpperCase()
                : "LIV";
            const isToday = dayNum === todayJsDay;
            const completed = findCompletedForRoutine(routine.title);
            const estMinutes = estimateRoutineDurationMinutes(prescs);
            const railColor = completed
              ? "bg-emerald-400"
              : isToday
                ? "bg-lima"
                : "bg-foreground/15";

            return (
              <div
                key={routine.id}
                className="relative min-h-[64px] pl-3.5 pr-3 py-2.5 flex items-center gap-3 active:bg-foreground/[0.04] transition-colors"
              >
                <span className={`selye-rail ${railColor}`} aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => setDetailRoutine(routine)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <div className="w-[40px] shrink-0 text-center">
                    <span
                      className={`block t-data text-[11px] font-bold ${
                        completed
                          ? "text-emerald-500 dark:text-emerald-400"
                          : isToday
                            ? "text-accent-text"
                            : "text-muted"
                      }`}
                    >
                      {dayShort}
                    </span>
                  </div>

                  <span className="w-px h-8 bg-line shrink-0" aria-hidden="true" />

                  <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-foreground truncate leading-snug">
                      {routine.title}
                    </span>
                    <span className="text-xs text-muted truncate t-data">
                      {completed
                        ? `Feito hoje · ${completed.durationMinutes} min`
                        : `${prescs.length} exerc · ~${estMinutes || 40} min`}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onStart(routine.id, routine.title)}
                  aria-label={`Iniciar ${routine.title}`}
                  className={`h-10 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform cursor-pointer ${
                    completed
                      ? "border border-emerald-500/40 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                      : "bg-lima text-grafite shadow-sm"
                  }`}
                >
                  {completed ? (
                    <Check size={14} strokeWidth={2.5} />
                  ) : (
                    <Play size={12} fill="currentColor" />
                  )}
                  <span>
                    {startingId === routine.id
                      ? "..."
                      : completed
                        ? "Repetir"
                        : "Iniciar"}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Sheet de Detalhes da Ficha */}
      <MobileBottomSheet
        open={Boolean(detailRoutine)}
        onClose={() => setDetailRoutine(null)}
        title={detailRoutine?.title}
        subtitle={
          detailRoutine
            ? `${activeDetailPrescs.length} exercícios · ${countTotalSets(activeDetailPrescs)} séries`
            : undefined
        }
        accent={activeDetailDone ? "emerald" : "lima"}
      >
        {detailRoutine && (
          <div className="p-4 flex flex-col gap-4">
            {activeDetailPrescs.length > 0 && (
              <div className="rounded-2xl border border-line divide-y divide-line overflow-hidden">
                {activeDetailPrescs.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <span className="text-sm font-medium text-foreground truncate min-w-0">
                      {p.exerciseNamePt}
                    </span>
                    <span className="t-data text-xs text-muted whitespace-nowrap shrink-0">
                      {p.targetSets ?? 3}×{p.targetReps || "10"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                const target = detailRoutine;
                setDetailRoutine(null);
                onStart(target.id, target.title);
              }}
              className="btn btn-primary h-12 w-full rounded-full text-sm font-semibold active:scale-[0.98]"
            >
              <Play size={15} fill="currentColor" />
              <span>
                {activeDetailDone ? "Repetir treino" : "Iniciar treino"}
              </span>
            </button>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-line">
              <Link
                href={`/treinos/${detailRoutine.id}/editar`}
                onClick={() => setDetailRoutine(null)}
                className="min-h-[44px] rounded-xl border border-line bg-foreground/[0.02] flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground active:scale-95 transition-transform"
              >
                <Pencil size={14} />
                <span>Editar</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  const id = detailRoutine.id;
                  setDetailRoutine(null);
                  onDuplicate(id);
                }}
                className="min-h-[44px] rounded-xl border border-line bg-foreground/[0.02] flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground active:scale-95 transition-transform cursor-pointer"
              >
                <Copy size={14} />
                <span>Duplicar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = {
                    id: detailRoutine.id,
                    title: detailRoutine.title,
                  };
                  setDetailRoutine(null);
                  onRequestDelete(target);
                }}
                className="min-h-[44px] rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-center justify-center gap-1.5 text-xs font-semibold text-rose-500 active:scale-95 transition-transform cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Excluir</span>
              </button>
            </div>

            <Link
              href="/treinos/novo"
              onClick={() => setDetailRoutine(null)}
              className="flex items-center justify-between px-3 py-2 text-xs font-medium text-muted hover:text-foreground"
            >
              <span>Criar outra ficha</span>
              <ChevronRight size={14} />
            </Link>
          </div>
        )}
      </MobileBottomSheet>
    </div>
  );
}
