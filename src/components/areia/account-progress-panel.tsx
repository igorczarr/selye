"use client";

import { useEffect, useState } from "react";
import { HeartPulse, Lock } from "lucide-react";
import { getAreiaEuSnapshot } from "@/actions/areia-eu";
import type { AreiaEuSnapshot } from "@/actions/areia-types";
import { AnnualStreakCard } from "@/components/areia/annual-streak-card";
import { JumpAnalyzerCard } from "@/components/areia/jump-analyzer-card";

export function AccountProgressPanel() {
  const [data, setData] = useState<AreiaEuSnapshot | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAreiaEuSnapshot()
      .then((snap) => {
        if (active) setData(snap);
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMsg(
            err instanceof Error
              ? "Não foi possível carregar seu progresso agora."
              : "Erro ao carregar progresso."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (errorMsg) {
    return (
      <div className="py-6 text-center text-xs text-muted rounded-2xl border border-line bg-surface">
        {errorMsg}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-3 py-2">
        <div className="skeleton h-40 w-full rounded-3xl" />
        <div className="skeleton h-48 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-1 text-foreground">
      <div className="border-b border-line pb-2.5">
        <h2 className="text-lg font-bold tracking-tight">Progresso</h2>
        <p className="text-xs text-muted mt-0.5">
          Sua consistência no ano, vitalidade, evolução de salto e histórico físico privado.
        </p>
      </div>

      {data.habitTrackerEnabled && (
        <section className="rounded-2xl bg-noite text-osso border border-white/10 p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-lima/20 text-lima flex items-center justify-center shrink-0">
              <HeartPulse size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-lima">
                Vitalidade & Recuperação
              </p>
              <p className="text-sm font-bold text-white truncate">{data.vitality.headlinePt}</p>
              <p className="text-[11px] text-nevoa line-clamp-2">{data.vitality.summaryPt}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="t-data text-3xl font-bold text-lima leading-none block">
              {data.vitality.score}
            </span>
            <span className="text-[10px] text-nevoa">/100</span>
          </div>
        </section>
      )}

      <AnnualStreakCard consistency={data.consistency} athleteName={data.userName} />

      <JumpAnalyzerCard
        userName={data.userName}
        sandSport={data.sandSport}
        weeklyStreak={data.weeklyStreak}
        daysUntilChampionship={data.daysUntilChampionship}
        jumps={data.jumps}
        summary={data.jumpSummary}
      />

      {data.privatePainHistory.length > 0 && (
        <section className="card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
              <Lock size={13} className="text-muted" />
              <span>Histórico físico</span>
            </h3>
            <span className="text-[10px] text-muted">Só você vê</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {data.privatePainHistory.map((item, idx) => (
              <div
                key={`${item.dateStr}-${idx}`}
                className="rounded-xl border border-line bg-foreground/[0.02] px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {item.regionsPt.join(", ")}
                  </span>
                  <span className="t-data text-[10px] text-muted">{item.dateStr}</span>
                </div>
                <p className="text-[11px] text-muted mt-0.5">
                  {item.impactPt}
                  {item.note ? ` · ${item.note}` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
