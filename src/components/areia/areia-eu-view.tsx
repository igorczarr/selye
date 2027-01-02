"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import type { AreiaEuSnapshot } from "@/actions/areia-types";
import type { SocialTurmaSnapshot } from "@/actions/areia-social";
import type { FriendsNetworkSnapshot } from "@/actions/areia-friends";
import type { DuplaSummaryDto } from "@/actions/areia-dupla";
import { EuNewsFeed } from "@/components/areia/eu-news-feed";
import { EuEditorialProfile } from "@/components/areia/eu-editorial-profile";
import { GamesDiaryTab } from "@/components/areia/games-diary-tab";
import { TurmaFriendsSection } from "@/components/areia/turma-friends-section";
import { AccountProgressPanel } from "@/components/areia/account-progress-panel";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

export type EuViewMode = "feed" | "perfil" | "jogos" | "parcerias";

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("") || "AT"
  );
}

export function AreiaEuView({
  data,
  social,
  network,
  dupla,
  initialMode = "feed",
  openNewMatch = false,
  openComposer = false,
  openProgressSheet = false,
}: {
  data: AreiaEuSnapshot;
  social: SocialTurmaSnapshot;
  network: FriendsNetworkSnapshot;
  dupla: DuplaSummaryDto;
  initialMode?: EuViewMode;
  openNewMatch?: boolean;
  openComposer?: boolean;
  openProgressSheet?: boolean;
}) {
  const { user } = useUser();
  const [mode, setMode] = useState<EuViewMode>(openNewMatch ? "jogos" : initialMode);
  const [progressOpen, setProgressOpen] = useState(openProgressSheet);
  const [composerSignal, setComposerSignal] = useState(openComposer);
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const openFeedWithComposer = () => {
    setComposerSignal(true);
    setMode("feed");
  };

  const ownPosts = social.feedPosts.filter((p) => p.isOwnPost);

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      {feedback && (
        <p className="rounded-2xl border border-lima/45 bg-lima/10 px-4 py-2.5 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {mode === "feed" && (
        <EuNewsFeed
          currentUserName={data.userName}
          currentUserUsername={data.userUsername}
          currentUserAvatarUrl={user?.imageUrl}
          dupla={dupla}
          friends={network.friends}
          groups={social.groups}
          posts={social.feedPosts}
          recentSessions={social.recentSessions}
          activeDaysInYear={data.consistency.activeDaysInYear}
          totalDaysInYear={data.consistency.totalDaysInYear}
          onOpenMyProfile={() => setMode("perfil")}
          onOpenParcerias={() => setMode("parcerias")}
          composerOpenInitial={composerSignal}
        />
      )}

      {mode === "perfil" && (
        <EuEditorialProfile
          data={data}
          dupla={dupla}
          avatarUrl={user?.imageUrl}
          ownPosts={ownPosts}
          friendsCount={network.friends.length}
          onBackToFeed={() => {
            setComposerSignal(false);
            setMode("feed");
          }}
          onOpenGames={() => setMode("jogos")}
          onOpenParcerias={() => setMode("parcerias")}
          onOpenProgress={() => setProgressOpen(true)}
          onQuickPublish={openFeedWithComposer}
        />
      )}

      {mode === "jogos" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMode("feed")}
              className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Feed</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("perfil")}
              className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground cursor-pointer"
            >
              Meu Perfil
            </button>
          </div>
          <GamesDiaryTab
            userName={data.userName}
            sandSport={data.sandSport}
            weeklyLoadLabel={data.weeklyLoadLabel}
            activeDaysInYear={data.consistency.activeDaysInYear}
            totalDaysInYear={data.consistency.totalDaysInYear}
            matches={data.matches}
            friends={data.friends}
          />
        </div>
      )}

      {mode === "parcerias" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMode("feed")}
              className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Feed</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("perfil")}
              className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground cursor-pointer"
            >
              Meu Perfil
            </button>
          </div>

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
