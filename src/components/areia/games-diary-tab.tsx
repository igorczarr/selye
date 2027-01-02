"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Share2, Trophy, Users } from "lucide-react";
import { logAreiaGameActivity } from "@/actions/areia-eu";
import type { FriendAthleteDto } from "@/actions/areia-friends";
import type { MatchEntryDto } from "@/actions/areia-types";
import type { MatchParticipantRef, SandSportCode } from "@/core/areia/types";
import { generateAndShareActivityCard } from "@/components/areia/share-activity-card";

function resolveParticipant(
  friends: FriendAthleteDto[],
  selectedId: string,
  manualName: string
): MatchParticipantRef | null {
  if (selectedId) {
    const f = friends.find((x) => x.id === selectedId);
    if (f) return { name: f.name.split(/\s+/)[0] || f.name, userId: f.id, username: f.username };
  }
  const clean = manualName.trim();
  return clean ? { name: clean } : null;
}

export function GamesDiaryTab({
  userName,
  sandSport,
  weeklyLoadLabel,
  activeDaysInYear,
  totalDaysInYear,
  matches,
  friends,
}: {
  userName: string;
  sandSport: SandSportCode;
  weeklyLoadLabel: string;
  activeDaysInYear: number;
  totalDaysInYear: number;
  matches: MatchEntryDto[];
  friends: FriendAthleteDto[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<"match" | "baba">("match");

  // Modo Partida / Torneio
  const [partnerId, setPartnerId] = useState("");
  const [partnerManual, setPartnerManual] = useState("");
  const [opp1Id, setOpp1Id] = useState("");
  const [opp1Manual, setOpp1Manual] = useState("");
  const [opp2Id, setOpp2Id] = useState("");
  const [opp2Manual, setOpp2Manual] = useState("");
  const [outcome, setOutcome] = useState<"win" | "loss">("win");
  const [scoreText, setScoreText] = useState("");

  // Modo Baba / Rachão (atividade única tipo GymRats)
  const [locationName, setLocationName] = useState("");
  const [gamesPlayedCount, setGamesPlayedCount] = useState("10");
  const [shareToFeed, setShareToFeed] = useState(true);

  const [durationMinutes, setDurationMinutes] = useState(90);
  const [rpe, setRpe] = useState(7);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = () => {
    setFeedback(null);
    const partner = resolveParticipant(friends, partnerId, partnerManual);
    const opps = [
      resolveParticipant(friends, opp1Id, opp1Manual),
      resolveParticipant(friends, opp2Id, opp2Manual),
    ].filter((x): x is MatchParticipantRef => x !== null);

    startTransition(async () => {
      await logAreiaGameActivity({
        mode,
        sandSport,
        partnerName: partner?.name,
        partnerUserId: partner?.userId,
        partnerUsername: partner?.username,
        opponents: opps,
        outcome: mode === "baba" ? "rachao" : outcome,
        scoreText: mode === "match" ? scoreText : undefined,
        gamesPlayedCount: mode === "baba" ? Number(gamesPlayedCount) || undefined : undefined,
        locationName: mode === "baba" ? locationName : undefined,
        durationMinutes,
        rpe,
        shareToFeed,
      });
      setPartnerId("");
      setPartnerManual("");
      setOpp1Id("");
      setOpp1Manual("");
      setOpp2Id("");
      setOpp2Manual("");
      setScoreText("");
      setLocationName("");
      setFeedback(
        mode === "baba"
          ? "Baba registrado como atividade física e somado na streak!"
          : "Partida registrada e amigos marcados foram avisados!"
      );
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="card p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="t-h3 inline-flex items-center gap-1.5">
            <Trophy size={16} className="text-accent-text" />
            <span>Diário de jogos</span>
          </h2>
          <span className="text-xs font-semibold text-muted">{weeklyLoadLabel}</span>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-full bg-background border border-line gap-1">
          <button
            type="button"
            onClick={() => { setMode("match"); setDurationMinutes(45); }}
            className={`h-9 rounded-full text-xs font-bold cursor-pointer ${
              mode === "match" ? "bg-lima text-grafite" : "text-muted hover:text-foreground"
            }`}
          >
            Partida / Torneio
          </button>
          <button
            type="button"
            onClick={() => { setMode("baba"); setDurationMinutes(90); }}
            className={`h-9 rounded-full text-xs font-bold cursor-pointer ${
              mode === "baba" ? "bg-lima text-grafite" : "text-muted hover:text-foreground"
            }`}
          >
            Baba / Rachão
          </button>
        </div>

        {mode === "match" ? (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              {(["win", "loss"] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOutcome(o)}
                  className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                    outcome === o ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                  }`}
                >
                  {o === "win" ? "Vitória" : "Derrota"}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">Sua dupla (amigo ou nome)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {friends.length > 0 && (
                  <select value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground">
                    <option value="">Escolher amigo...</option>
                    {friends.map((f) => (
                      <option key={f.id} value={f.id}>@{f.username} · {f.name}</option>
                    ))}
                  </select>
                )}
                <input type="text" value={partnerManual} onChange={(e) => { setPartnerManual(e.target.value); setPartnerId(""); }} placeholder="Ou digite o nome" className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">Contra quem (até 2)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {friends.length > 0 ? (
                  <select value={opp1Id} onChange={(e) => setOpp1Id(e.target.value)} className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground">
                    <option value="">Adversário 1 (amigo)</option>
                    {friends.map((f) => (
                      <option key={f.id} value={f.id}>@{f.username} · {f.name}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" value={opp1Manual} onChange={(e) => setOpp1Manual(e.target.value)} placeholder="Adversário 1" className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground" />
                )}
                {friends.length > 0 ? (
                  <select value={opp2Id} onChange={(e) => setOpp2Id(e.target.value)} className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground">
                    <option value="">Adversário 2 (amigo)</option>
                    {friends.map((f) => (
                      <option key={f.id} value={f.id}>@{f.username} · {f.name}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" value={opp2Manual} onChange={(e) => setOpp2Manual(e.target.value)} placeholder="Adversário 2" className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground" />
                )}
              </div>
              {friends.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={opp1Manual} onChange={(e) => { setOpp1Manual(e.target.value); setOpp1Id(""); }} placeholder="Ou nome adv. 1" className="h-9 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground" />
                  <input type="text" value={opp2Manual} onChange={(e) => { setOpp2Manual(e.target.value); setOpp2Id(""); }} placeholder="Ou nome adv. 2" className="h-9 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground" />
                </div>
              )}
            </div>

            <input type="text" value={scoreText} onChange={(e) => setScoreText(e.target.value)} placeholder="Placar (ex.: 18x14)" className="h-10 px-3 rounded-xl border border-line bg-background text-base text-foreground t-data" />
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input type="checkbox" checked={shareToFeed} onChange={(e) => setShareToFeed(e.target.checked)} className="w-4 h-4 accent-lime-400" />
              <span>Publicar resultado no perfil e na comunidade</span>
            </label>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <p className="text-xs text-muted">
              Várias duplas e muitos sets? Registre tudo como uma única atividade física, estilo GymRats.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" value={locationName} onChange={(e) => setLocationName(e.target.value)} placeholder="Arena / local (ex.: Baba na Arena)" className="h-10 px-3 rounded-xl border border-line bg-background text-base text-foreground" />
              <input type="number" inputMode="numeric" value={gamesPlayedCount} onChange={(e) => setGamesPlayedCount(e.target.value)} placeholder="Qtd. de jogos (ex.: 10)" className="h-10 px-3 rounded-xl border border-line bg-background text-base text-foreground t-data" />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input type="checkbox" checked={shareToFeed} onChange={(e) => setShareToFeed(e.target.checked)} className="w-4 h-4 accent-lime-400" />
              <span>Postar check-in no Feed da Turma</span>
            </label>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          {(mode === "baba" ? [60, 90, 120, 150] : [30, 45, 60, 90]).map((min) => (
            <button key={min} type="button" onClick={() => setDurationMinutes(min)} className={`min-h-[38px] rounded-xl border t-data text-xs font-bold cursor-pointer ${durationMinutes === min ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-muted"}`}>
              {min}m
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[{ v: 4, label: "Leve" }, { v: 6, label: "Bom" }, { v: 8, label: "Puxado" }, { v: 10, label: "Limite" }].map((opt) => (
            <button key={opt.v} type="button" onClick={() => setRpe(opt.v)} className={`min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer ${rpe === opt.v ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-muted"}`}>
              {opt.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={handleSave} disabled={isPending} className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full">
          {isPending ? "Salvando..." : mode === "baba" ? "Registrar baba" : "Registrar partida"}
        </button>

        {feedback && (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-accent-text">{feedback}</span>
            <Link href="/turma" className="font-semibold underline text-foreground shrink-0">Ver Turma</Link>
          </div>
        )}
      </section>

      {matches.length > 0 && (
        <section className="card p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground">Histórico</span>
            <Link href="/turma" className="text-[11px] font-semibold text-muted hover:text-foreground inline-flex items-center gap-1">
              <Users size={12} />
              <span>Amigos</span>
            </Link>
          </div>
          {matches.map((m) => {
            const oppText = m.opponents.map((o) => (o.username ? `@${o.username}` : o.name)).join(" e ");
            const summaryTitle =
              m.mode === "baba"
                ? `${m.locationName || "Baba / rachão"}${m.gamesPlayedCount ? ` · ~${m.gamesPlayedCount} jogos` : ""}`
                : `${m.outcome === "win" ? "Vitória" : "Derrota"}${m.partnerName ? ` com ${m.partnerUsername ? `@${m.partnerUsername}` : m.partnerName}` : ""}${oppText ? ` vs ${oppText}` : ""}`;
            return (
              <div key={m.id} className="flex items-center justify-between gap-2 text-xs py-2 border-b border-line last:border-b-0">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{summaryTitle}</p>
                  <p className="text-muted">
                    {m.dateStr} · {m.durationMinutes}m{m.scoreText ? ` · ${m.scoreText}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    generateAndShareActivityCard({
                      athleteName: userName,
                      badge: m.mode === "baba" ? "Baba / Rachão" : "Partida",
                      activityTitle: summaryTitle,
                      headline: m.scoreText ? `Placar: ${m.scoreText}` : "Mais um pra conta!",
                      durationMinutes: m.durationMinutes,
                      activeDaysInYear,
                      totalDaysInYear,
                    })
                  }
                  className="h-8 px-2.5 rounded-full border border-line text-[11px] font-semibold text-foreground inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Share2 size={12} />
                  <span>Card</span>
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
