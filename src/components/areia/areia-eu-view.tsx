"use client";

import { useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Plus, Trophy, Users } from "lucide-react";
import type { AreiaEuSnapshot } from "@/actions/areia-types";
import type { SocialTurmaSnapshot } from "@/actions/areia-social";
import type { FriendsNetworkSnapshot } from "@/actions/areia-friends";
import type { DuplaSummaryDto } from "@/actions/areia-dupla";
import { SAND_SPORT_LABELS } from "@/core/areia/types";
import { EuProfileFeed } from "@/components/areia/eu-profile-feed";
import { GamesDiaryTab } from "@/components/areia/games-diary-tab";
import { TurmaFriendsSection } from "@/components/areia/turma-friends-section";
import { AccountProgressPanel } from "@/components/areia/account-progress-panel";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

type ProfileTab = "publicacoes" | "jogos" | "parcerias";

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || "AT";
}

export function AreiaEuView({
  data,
  social,
  network,
  dupla,
  initialTab = "publicacoes",
  openNewMatch = false,
  openProgressSheet = false,
}: {
  data: AreiaEuSnapshot;
  social: SocialTurmaSnapshot;
  network: FriendsNetworkSnapshot;
  dupla: DuplaSummaryDto;
  initialTab?: ProfileTab;
  openNewMatch?: boolean;
  openProgressSheet?: boolean;
}) {
  const { user } = useUser();
  const [tab, setTab] = useState<ProfileTab>(openNewMatch ? "jogos" : initialTab);
  const [progressOpen, setProgressOpen] = useState(openProgressSheet);
  const [feedback, setFeedback] = useState<string | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleQuickPost = () => {
    setTab("publicacoes");
    setTimeout(() => composerRef.current?.focus(), 60);
  };

  const avatarUrl = user?.imageUrl;

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      {/* Cabeçalho estilo perfil do Facebook */}
      <section className="rounded-3xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-sm)]">
        {/* Capa */}
        <div className="relative h-28 sm:h-32 bg-gradient-to-br from-noite via-grafite to-noite px-4 pt-3 flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {data.sandSports.map((sp) => (
              <span
                key={sp}
                className="px-2.5 py-0.5 rounded-full bg-white/12 text-[10px] font-semibold text-osso border border-white/10"
              >
                {SAND_SPORT_LABELS[sp]}
              </span>
            ))}
          </div>

          {data.championshipTitle && (
            <span className="px-2.5 py-1 rounded-full bg-lima/20 border border-lima/40 text-[11px] font-bold text-lima t-data inline-flex items-center gap-1 shrink-0">
              <Trophy size={11} />
              {data.daysUntilChampionship !== null && data.daysUntilChampionship > 0
                ? `${data.daysUntilChampionship}d · ${data.championshipTitle}`
                : data.championshipTitle}
            </span>
          )}
        </div>

        {/* Avatar sobreposto + nome + stats */}
        <div className="px-4 pb-4">
          <div className="-mt-10 flex items-end justify-between gap-3">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={data.userName}
                className="w-20 h-20 rounded-full object-cover ring-4 ring-surface bg-background shrink-0"
              />
            ) : (
              <span className="w-20 h-20 rounded-full ring-4 ring-surface bg-lima text-grafite text-2xl font-bold flex items-center justify-center shrink-0">
                {getInitials(data.userName)}
              </span>
            )}

            <button
              type="button"
              onClick={handleQuickPost}
              className="btn btn-primary h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1 mb-1 shrink-0"
            >
              <Plus size={14} />
              <span>Publicar</span>
            </button>
          </div>

          <div className="mt-2.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground leading-tight">
              {data.userName}
            </h1>
            <p className="text-xs text-muted mt-0.5">
              {data.userUsername ? `@${data.userUsername}` : "Atleta Selye"}
              {dupla.partner ? ` · Dupla com ${dupla.partner.partnerFirstName}` : ""}
            </p>
          </div>

          {/* Linha de estatísticas sociais */}
          <div className="mt-3 pt-3 border-t border-line flex items-center gap-4 text-xs flex-wrap">
            <button
              type="button"
              onClick={() => setTab("parcerias")}
              className="cursor-pointer hover:underline"
            >
              <strong className="t-data text-foreground">
                {network.friends.length + (dupla.partner ? 1 : 0)}
              </strong>{" "}
              <span className="text-muted">parcerias</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("jogos")}
              className="cursor-pointer hover:underline"
            >
              <strong className="t-data text-foreground">{data.matches.length}</strong>{" "}
              <span className="text-muted">jogos</span>
            </button>
            <button
              type="button"
              onClick={() => setProgressOpen(true)}
              className="cursor-pointer hover:underline"
            >
              <strong className="t-data text-foreground">{data.consistency.activeDaysInYear}</strong>{" "}
              <span className="text-muted">dias ativos</span>
            </button>
          </div>

          {/* Ações rápidas estilo Facebook */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab("jogos")}
              className="h-9 rounded-xl border border-line bg-background hover:border-lima text-xs font-semibold text-foreground inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trophy size={13} className="text-accent-text" />
              <span>Registrar jogo</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("parcerias")}
              className="h-9 rounded-xl border border-line bg-background hover:border-lima text-xs font-semibold text-foreground inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users size={13} className="text-accent-text" />
              <span>Parcerias</span>
            </button>
          </div>
        </div>
      </section>

      {/* Abas do Perfil: Publicações | Jogos | Parcerias */}
      <div className="grid grid-cols-3 p-1 rounded-full bg-surface border border-line gap-1">
        {(
          [
            { id: "publicacoes", label: "Publicações" },
            { id: "jogos", label: "Jogos" },
            { id: "parcerias", label: "Parcerias" },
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

      {feedback && (
        <p className="rounded-2xl border border-lima/45 bg-lima/10 px-4 py-2.5 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {tab === "publicacoes" && (
        <EuProfileFeed
          currentUserName={data.userName}
          dupla={dupla}
          friends={network.friends}
          groups={social.groups}
          posts={social.feedPosts}
          recentSessions={social.recentSessions}
          activeDaysInYear={data.consistency.activeDaysInYear}
          totalDaysInYear={data.consistency.totalDaysInYear}
          onOpenParcerias={() => setTab("parcerias")}
          composerFocusRef={composerRef}
        />
      )}

      {tab === "jogos" && (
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

      {tab === "parcerias" && (
        <div className="flex flex-col gap-3">
          {dupla.partner && (
            <section className="card p-4 flex items-center justify-between gap-3 border-lima/45 bg-lima/[0.06]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-11 h-11 rounded-full bg-lima text-grafite text-sm font-bold flex items-center justify-center shrink-0">
                  {getInitials(dupla.partner.partnerFirstName)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {dupla.partner.partnerFirstName}
                  </p>
                  <p className="text-xs text-muted">{dupla.partner.statusLabelPt}</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-lima text-grafite text-[10px] font-bold uppercase shrink-0">
                Dupla ativa
              </span>
            </section>
          )}
          <TurmaFriendsSection
            friends={network.friends}
            discover={network.discover}
            onFeedback={notify}
          />
        </div>
      )}

      {/* Compatibilidade para links ?aba=progresso / ?aba=salto */}
      <MobileBottomSheet
        open={progressOpen}
        onClose={() => setProgressOpen(false)}
        title="Progresso"
        accent="lima"
      >
        <div className="p-4">
          <AccountProgressPanel />
        </div>
      </MobileBottomSheet>
    </div>
  );
}
