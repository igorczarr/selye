"use client";

import { Flame, Trophy } from "lucide-react";
import type { WeeklyRankingEntryDto } from "@/actions/areia-social";

export function TurmaRankingTab({
  currentUserId,
  ranking,
}: {
  currentUserId: string;
  ranking: WeeklyRankingEntryDto[];
}) {
  return (
    <section className="card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-accent-text" />
          <h2 className="t-h3">Ranking da semana</h2>
        </div>
        <span className="text-[11px] text-muted">Estilo GymRats · dias ativos</span>
      </div>

      {ranking.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">
          Registre seu primeiro treino ou convide sua turma para começar a disputa.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {ranking.map((entry, idx) => {
            const isMe = entry.userId === currentUserId;
            return (
              <div
                key={entry.userId}
                className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 ${
                  isMe ? "border-lima bg-lima/10" : "border-line bg-surface"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full t-data text-xs font-bold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? "bg-lima text-grafite"
                        : "bg-foreground/[0.06] text-foreground"
                    }`}
                  >
                    {idx + 1}º
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">
                      {entry.name} {isMe ? "(Você)" : ""}
                    </p>
                    <p className="text-[11px] text-muted flex items-center gap-1.5">
                      <span>{entry.sessionsThisWeek} treinos · {entry.minutesThisWeek}m</span>
                      {entry.trainedToday && (
                        <span className="text-accent-text font-semibold">· Treinou hoje</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="t-data text-base font-bold text-foreground block leading-tight">
                    {entry.activeDaysThisWeek}d
                  </span>
                  {entry.weeklyStreak > 0 && (
                    <span className="text-[10px] text-accent-text inline-flex items-center gap-0.5 t-data">
                      <Flame size={10} />
                      {entry.weeklyStreak}s
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
