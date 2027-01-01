"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Lock, Trophy } from "lucide-react";
import {
  logAreiaMatch20s,
  updateAreiaPreferences,
} from "@/actions/areia-eu";
import { exportUserData } from "@/actions/profile";
import type { AreiaEuSnapshot } from "@/actions/areia-types";
import { SAND_SPORT_LABELS, type SandSportCode } from "@/core/areia/types";
import { formatStreakResumeMessage } from "@/core/areia/sand-voice";
import { JumpAnalyzerCard } from "@/components/areia/jump-analyzer-card";
import { MobileAccessCard } from "@/components/profile/mobile-access-card";
import { PushNotificationsCard } from "@/components/profile/push-notifications-card";

export function AreiaEuView({
  data,
  initialTab = "salto",
  openNewMatch = false,
}: {
  data: AreiaEuSnapshot;
  initialTab?: "salto" | "jogos" | "ajustes";
  openNewMatch?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"salto" | "jogos" | "ajustes">(
    openNewMatch ? "jogos" : initialTab
  );

  const [partnerName, setPartnerName] = useState("");
  const [outcome, setOutcome] = useState<"win" | "loss" | "rachao">("win");
  const [scoreText, setScoreText] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [rpe, setRpe] = useState(7);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  const [duplaPush, setDuplaPush] = useState(data.duplaNotificationsEnabled);
  const [sport, setSport] = useState<SandSportCode>(data.sandSport);

  const handleSaveMatch = () => {
    setMatchFeedback(null);
    startTransition(async () => {
      await logAreiaMatch20s({
        sandSport: sport,
        partnerName,
        outcome,
        scoreText,
        durationMinutes,
        rpe,
      });
      setPartnerName("");
      setScoreText("");
      setMatchFeedback("Jogo registrado em segundos.");
      router.refresh();
    });
  };

  const handleToggleDuplaPush = () => {
    const next = !duplaPush;
    setDuplaPush(next);
    startTransition(async () => {
      await updateAreiaPreferences({ duplaNotificationsEnabled: next });
      router.refresh();
    });
  };

  const handleSwitchSport = (nextSport: SandSportCode) => {
    setSport(nextSport);
    startTransition(async () => {
      await updateAreiaPreferences({ sandSport: nextSport });
      router.refresh();
    });
  };

  const handleExport = async () => {
    const exported = await exportUserData();
    const blob = new Blob([JSON.stringify(exported, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `selye-dados-${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
      <header className="flex items-center justify-between gap-3">
        <div>
          <span className="t-label">{SAND_SPORT_LABELS[sport]}</span>
          <h1 className="t-h1 mt-0.5">{data.userName}</h1>
          <p className="text-xs text-muted mt-0.5">
            {data.weeklyStreak > 0
              ? `${data.weeklyStreak} ${data.weeklyStreak === 1 ? "semana" : "semanas"} seguidas · ${data.weeklyLoadLabel}`
              : formatStreakResumeMessage(1)}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-3 p-1 rounded-full bg-surface border border-line gap-1">
        {(
          [
            { id: "salto", label: "Salto" },
            { id: "jogos", label: "Jogos" },
            { id: "ajustes", label: "Ajustes" },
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

      {tab === "salto" && (
        <JumpAnalyzerCard
          userName={data.userName}
          sandSport={sport}
          weeklyStreak={data.weeklyStreak}
          daysUntilChampionship={data.daysUntilChampionship}
          jumps={data.jumps}
          summary={data.jumpSummary}
        />
      )}

      {tab === "jogos" && (
        <div className="flex flex-col gap-4">
          <section className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="t-h3 inline-flex items-center gap-1.5">
                <Trophy size={16} className="text-accent-text" />
                <span>Diário de jogo (20s)</span>
              </h2>
              <span className="text-xs font-semibold text-muted">
                {data.weeklyLoadLabel}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "win", label: "Vitória" },
                  { id: "loss", label: "Derrota" },
                  { id: "rachao", label: "Rachão" },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOutcome(o.id)}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                    outcome === o.id ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Com quem jogou"
                className="h-11 px-3 rounded-xl border border-line bg-background text-base text-foreground"
              />
              <input
                type="text"
                value={scoreText}
                onChange={(e) => setScoreText(e.target.value)}
                placeholder="Placar (ex.: 18x14)"
                className="h-11 px-3 rounded-xl border border-line bg-background text-base text-foreground t-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted">Duração</span>
              <div className="grid grid-cols-4 gap-2">
                {[30, 45, 60, 90].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDurationMinutes(min)}
                    className={`min-h-[40px] rounded-xl border t-data text-xs font-bold cursor-pointer ${
                      durationMinutes === min ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-muted"
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted">Esforço</span>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { v: 4, label: "Leve" },
                  { v: 6, label: "Bom" },
                  { v: 8, label: "Puxado" },
                  { v: 10, label: "Limite" },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => setRpe(opt.v)}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold cursor-pointer ${
                      rpe === opt.v ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-muted"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveMatch}
              disabled={isPending}
              className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
            >
              {isPending ? "Salvando..." : "Salvar jogo"}
            </button>
            {matchFeedback && (
              <p className="text-xs font-semibold text-accent-text">{matchFeedback}</p>
            )}
          </section>

          {data.matches.length > 0 && (
            <section className="card p-4 flex flex-col gap-2">
              <span className="text-xs font-bold text-foreground">Últimos jogos</span>
              {data.matches.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-line last:border-b-0">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">
                      {m.outcome === "win" ? "Vitória" : m.outcome === "loss" ? "Derrota" : "Rachão"}
                      {m.partnerName ? ` · com ${m.partnerName}` : ""}
                      {m.scoreText ? ` (${m.scoreText})` : ""}
                    </p>
                    <p className="text-muted">{m.dateStr}</p>
                  </div>
                  <span className="t-data text-muted shrink-0">{m.durationMinutes}m</span>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {tab === "ajustes" && (
        <div className="flex flex-col gap-4">
          <section className="card p-4 flex flex-col gap-2.5">
            <span className="text-xs font-bold text-foreground">Esporte</span>
            <div className="grid grid-cols-2 gap-2">
              {(["footvolley", "beach_volleyball"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSwitchSport(code)}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                    sport === code ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                  }`}
                >
                  {SAND_SPORT_LABELS[code]}
                </button>
              ))}
            </div>
          </section>

          <section className="card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">Avisos da dupla</p>
              <p className="text-xs text-muted mt-0.5">
                Máx. 1 automático/dia · silêncio 22h–7h · dor nunca vai para a tela bloqueada.
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleDuplaPush}
              aria-pressed={duplaPush}
              className={`h-9 px-4 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                duplaPush ? "bg-lima text-grafite" : "border border-line bg-surface text-muted"
              }`}
            >
              {duplaPush ? "Ligado" : "Desligado"}
            </button>
          </section>

          <MobileAccessCard />
          <PushNotificationsCard />

          <section className="card p-4 flex flex-col gap-2">
            <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-1.5">
              <Lock size={14} className="text-accent-text" />
              <span>Histórico privado de dor</span>
            </h3>
            <p className="text-[11px] text-muted">
              Visível só para você levar ao fisioterapeuta. O Selye não faz diagnóstico médico.
            </p>
            {data.privatePainHistory.length === 0 ? (
              <p className="text-xs text-muted pt-1">Nenhum incômodo registrado recentemente.</p>
            ) : (
              data.privatePainHistory.map((item, idx) => (
                <div key={`${item.dateStr}-${idx}`} className="flex items-center justify-between gap-2 text-xs py-1 border-b border-line last:border-b-0">
                  <span className="font-semibold text-foreground">{item.regionsPt.join(", ")}</span>
                  <span className="text-muted">{item.impactPt} · {item.dateStr}</span>
                </div>
              ))
            )}
          </section>

          <button
            type="button"
            onClick={handleExport}
            className="btn btn-ghost h-11 rounded-full border border-line text-xs font-semibold inline-flex items-center justify-center gap-2"
          >
            <Download size={14} />
            <span>Exportar meus dados (LGPD)</span>
          </button>
        </div>
      )}
    </div>
  );
}
