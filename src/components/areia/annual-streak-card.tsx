"use client";

import { useState } from "react";
import { Flame, Share2, CalendarCheck2 } from "lucide-react";
import type { AnnualConsistencySummary } from "@/core/areia/activity-consistency";
import { generateAndShareActivityCard } from "@/components/areia/share-activity-card";

export function AnnualStreakCard({
  consistency,
  athleteName,
}: {
  consistency: AnnualConsistencySummary;
  athleteName: string;
}) {
  const [sharing, setSharing] = useState(false);

  const handleShareYear = async () => {
    setSharing(true);
    try {
      await generateAndShareActivityCard({
        athleteName,
        badge: `${consistency.year} · Consistência`,
        activityTitle: `${consistency.activeDaysInYear} dias ativos`,
        headline: `Sequência de ${consistency.currentDailyStreak}d · ${consistency.currentWeeklyStreak} sem`,
        activeDaysInYear: consistency.activeDaysInYear,
        totalDaysInYear: consistency.totalDaysInYear,
      });
    } finally {
      setSharing(false);
    }
  };

  return (
    <section className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-text inline-flex items-center gap-1.5">
            <CalendarCheck2 size={13} />
            Dias ativos em {consistency.year}
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="t-data text-3xl sm:text-4xl font-bold text-foreground">
              {consistency.activeDaysInYear}
            </span>
            <span className="t-data text-sm text-muted">
              / {consistency.totalDaysInYear} dias
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleShareYear}
          disabled={sharing}
          className="h-9 px-3.5 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Share2 size={13} />
          <span>{sharing ? "Gerando..." : "Compartilhar"}</span>
        </button>
      </div>

      {/* Barra de progresso anual */}
      <div className="w-full h-2 rounded-full bg-foreground/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-lima transition-all duration-500"
          style={{
            width: `${Math.max(consistency.activeDaysInYear > 0 ? 3 : 0, consistency.yearProgressPercent)}%`,
          }}
        />
      </div>

      {/* 3 métricas diretas */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-line bg-foreground/[0.02] p-3">
          <span className="text-[11px] text-muted block">Streak diária</span>
          <span className="t-data text-lg font-bold text-foreground inline-flex items-center gap-1 mt-0.5">
            <Flame size={15} className="text-accent-text" />
            {consistency.currentDailyStreak}d
          </span>
        </div>
        <div className="rounded-2xl border border-line bg-foreground/[0.02] p-3">
          <span className="text-[11px] text-muted block">Recorde diário</span>
          <span className="t-data text-lg font-bold text-foreground block mt-0.5">
            {consistency.bestDailyStreak}d
          </span>
        </div>
        <div className="rounded-2xl border border-line bg-foreground/[0.02] p-3">
          <span className="text-[11px] text-muted block">Semanas</span>
          <span className="t-data text-lg font-bold text-foreground block mt-0.5">
            {consistency.currentWeeklyStreak}
          </span>
        </div>
      </div>

      {/* Heatmap compacto últimas 12 semanas (84 dias) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>Últimas 12 semanas</span>
          <span className="t-data">Dia {consistency.dayOfYear}/{consistency.totalDaysInYear}</span>
        </div>
        <div
          className="grid grid-cols-12 sm:grid-cols-14 gap-1"
          aria-label="Mapa de dias ativos nas últimas 12 semanas"
        >
          {consistency.last84DaysHeatmap.map((cell) => (
            <span
              key={cell.dateStr}
              title={`${cell.dateStr}: ${cell.active ? "Ativo" : "Descanso"}`}
              className={`h-3 rounded-[4px] transition-colors ${
                cell.active
                  ? "bg-lima"
                  : "bg-foreground/[0.08]"
              } ${cell.isToday ? "ring-1 ring-foreground ring-offset-1 ring-offset-surface" : ""}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
