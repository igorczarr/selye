"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Pencil, Trophy } from "lucide-react";
import { saveAreiaChampionship } from "@/actions/areia-plan";
import type { AreiaHomeAndPlanSnapshot } from "@/actions/areia-types";
import {
  SAND_SPORT_LABELS,
  type ChampionshipPriority,
  type SandSportCode,
} from "@/core/areia/types";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

const WEEK_OPTIONS = [
  { jsDay: 1, label: "Seg" },
  { jsDay: 2, label: "Ter" },
  { jsDay: 3, label: "Qua" },
  { jsDay: 4, label: "Qui" },
  { jsDay: 5, label: "Sex" },
  { jsDay: 6, label: "Sáb" },
  { jsDay: 0, label: "Dom" },
] as const;

export function AreiaPlanoView({ data }: { data: AreiaHomeAndPlanSnapshot }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [sandSport, setSandSport] = useState<SandSportCode>(data.sandSport);
  const [eventTitle, setEventTitle] = useState(
    data.championship?.eventTitle ?? "Próximo campeonato"
  );
  const [targetDate, setTargetDate] = useState(
    data.championship?.targetDate ?? data.todayStr
  );
  const [priority, setPriority] = useState<ChampionshipPriority>(
    data.championship?.priority ?? "principal"
  );
  const [ctDays, setCtDays] = useState<number[]>(
    data.championship?.ctDays ?? [2, 4]
  );
  const [physicalDays, setPhysicalDays] = useState<number[]>(
    data.championship?.physicalDays ?? [1, 3]
  );

  const toggleDay = (
    list: number[],
    setter: (v: number[]) => void,
    jsDay: number
  ) => {
    setter(
      list.includes(jsDay) ? list.filter((d) => d !== jsDay) : [...list, jsDay]
    );
  };

  const handleSave = () => {
    startTransition(async () => {
      await saveAreiaChampionship({
        sandSport,
        eventTitle,
        targetDate,
        priority,
        ctDays,
        physicalDays: physicalDays.length > 0 ? physicalDays : [1, 3],
      });
      setEditOpen(false);
      router.refresh();
    });
  };

  const days = data.roadmap.daysUntil;

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
      <header className="flex items-start justify-between gap-3">
        <div>
          <span className="t-label">
            {SAND_SPORT_LABELS[data.sandSport]} ·{" "}
            {data.championship?.priority === "preparatorio"
              ? "Preparatório"
              : "Principal"}
          </span>
          <h1 className="t-h1 mt-1">
            {data.championship?.eventTitle ?? "Seu plano até a quadra"}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="h-10 px-3.5 rounded-full border border-line bg-surface text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Pencil size={13} />
          <span>Editar</span>
        </button>
      </header>

      {/* Contagem regressiva */}
      <section className="rounded-3xl p-5 bg-noite text-osso border border-white/10 shadow-[var(--shadow-md)] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-lima inline-flex items-center gap-1.5">
            <Trophy size={14} />
            {data.roadmap.currentPhase.labelPt}
          </span>
          <p className="text-sm text-nevoa mt-1">
            {data.roadmap.currentPhase.focusPt}
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="t-data text-3xl sm:text-4xl font-bold text-white leading-none block">
            {days > 0 ? `${days}` : days === 0 ? "0" : "+"}
          </span>
          <span className="text-[11px] text-nevoa">
            {days > 0 ? "dias" : days === 0 ? "é hoje" : "concluído"}
          </span>
        </div>
      </section>

      {data.roadmap.shortNoticeMessagePt && (
        <p className="rounded-2xl border border-lima/40 bg-lima/10 px-4 py-3 text-xs font-medium text-foreground">
          {data.roadmap.shortNoticeMessagePt}
        </p>
      )}

      {/* Trilha de trás para frente */}
      <section className="card p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays size={16} className="text-accent-text" />
          <h2 className="t-h3">Caminho até o campeonato</h2>
        </div>

        <div className="flex flex-col gap-2.5">
          {data.roadmap.phases.map((phase) => {
            const active = phase.code === data.roadmap.currentPhase.code;
            return (
              <div
                key={phase.code}
                className={`rounded-2xl border px-4 py-3 flex items-start justify-between gap-3 ${
                  active
                    ? "border-lima bg-lima/12"
                    : "border-line bg-foreground/[0.015]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {phase.labelPt}
                    </span>
                    {active && (
                      <span className="px-2 py-0.5 rounded-full bg-lima text-grafite text-[10px] font-bold uppercase">
                        Agora
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted mt-0.5">{phase.focusPt}</p>
                </div>
                <span className="t-data text-[11px] text-muted shrink-0 pt-0.5">
                  {phase.windowLabelPt}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Semana encaixada com o CT */}
      <section className="card p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="t-h3">Sua semana</h2>
          <Link
            href="/treinos"
            className="text-xs font-semibold text-accent-text hover:underline"
          >
            Fichas de treino
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {data.weekSchedule.map((day) => {
            const isToday = day.jsDay === data.todayJsDay;
            return (
              <div
                key={day.jsDay}
                className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                  isToday
                    ? "border-lima bg-lima/10"
                    : "border-line bg-surface"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 text-xs font-bold t-data shrink-0 ${
                      isToday ? "text-accent-text" : "text-muted"
                    }`}
                  >
                    {day.shortLabelPt}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {day.slotLabelPt}
                      {day.isCtDay && day.isPhysicalDay ? " + CT" : ""}
                    </p>
                  </div>
                </div>
                <span className="t-data text-xs text-muted shrink-0">
                  {day.durationMinutes > 0 ? `${day.durationMinutes} min` : "Livre"}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-muted pt-1">
          {data.roadmap.coachReviewDisclaimer}
        </p>
      </section>

      {/* Editar campeonato */}
      <MobileBottomSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Editar campeonato"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { code: "footvolley", label: "Futevôlei" },
                { code: "beach_volleyball", label: "Vôlei de Praia" },
              ] as const
            ).map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setSandSport(s.code)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                  sandSport === s.code ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
            placeholder="Nome do campeonato"
            className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground"
          />

          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground t-data"
          />

          <div className="grid grid-cols-2 gap-2">
            {(["principal", "preparatorio"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                  priority === p ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-muted"
                }`}
              >
                {p === "principal" ? "Principal" : "Preparatório"}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted">Dias de CT / Quadra</span>
            <div className="grid grid-cols-7 gap-1">
              {WEEK_OPTIONS.map((d) => (
                <button
                  key={d.jsDay}
                  type="button"
                  onClick={() => toggleDay(ctDays, setCtDays, d.jsDay)}
                  className={`min-h-[40px] rounded-lg border text-[11px] font-bold cursor-pointer ${
                    ctDays.includes(d.jsDay) ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-muted"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted">Dias de treino físico</span>
            <div className="grid grid-cols-7 gap-1">
              {WEEK_OPTIONS.map((d) => (
                <button
                  key={d.jsDay}
                  type="button"
                  onClick={() => toggleDay(physicalDays, setPhysicalDays, d.jsDay)}
                  className={`min-h-[40px] rounded-lg border text-[11px] font-bold cursor-pointer ${
                    physicalDays.includes(d.jsDay) ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-muted"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
          >
            {isPending ? "Salvando..." : "Atualizar plano"}
          </button>
        </div>
      </MobileBottomSheet>
    </div>
  );
}
