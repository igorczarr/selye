"use client";

import { useState } from "react";
import type { AreiaEuSnapshot } from "@/actions/areia-types";
import { formatStreakResumeMessage } from "@/core/areia/sand-voice";
import { AnnualStreakCard } from "@/components/areia/annual-streak-card";
import { JumpAnalyzerCard } from "@/components/areia/jump-analyzer-card";
import { GamesDiaryTab } from "@/components/areia/games-diary-tab";

export function AreiaEuView({
  data,
  initialTab = "progresso",
  openNewMatch = false,
}: {
  data: AreiaEuSnapshot;
  initialTab?: "progresso" | "jogos";
  openNewMatch?: boolean;
}) {
  const [tab, setTab] = useState<"progresso" | "jogos">(
    openNewMatch ? "jogos" : initialTab
  );

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="t-h1">{data.userName}</h1>
          <p className="text-xs text-muted mt-0.5">
            {data.consistency.activeDaysInYear > 0
              ? `${data.consistency.activeDaysInYear}/${data.consistency.totalDaysInYear} dias ativos · ${data.weeklyLoadLabel}`
              : formatStreakResumeMessage(1)}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 p-1 rounded-full bg-surface border border-line gap-1">
        {(
          [
            { id: "progresso", label: "Progresso" },
            { id: "jogos", label: "Jogos" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-10 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              tab === item.id ? "bg-lima text-grafite" : "text-muted hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "progresso" ? (
        <div className="flex flex-col gap-4">
          <AnnualStreakCard consistency={data.consistency} athleteName={data.userName} />
          <JumpAnalyzerCard
            userName={data.userName}
            sandSport={data.sandSport}
            weeklyStreak={data.weeklyStreak}
            daysUntilChampionship={data.daysUntilChampionship}
            jumps={data.jumps}
            summary={data.jumpSummary}
          />
        </div>
      ) : (
        <GamesDiaryTab
          userName={data.userName}
          sandSport={data.sandSport}
          weeklyLoadLabel={data.weeklyLoadLabel}
          activeDaysInYear={data.consistency.activeDaysInYear}
          totalDaysInYear={data.consistency.totalDaysInYear}
          matches={data.matches}
          friends={data.friends}
        />
      )}
    </div>
  );
}
