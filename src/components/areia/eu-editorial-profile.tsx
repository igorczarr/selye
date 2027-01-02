"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Dumbbell,
  Plus,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import type { AreiaEuSnapshot } from "@/actions/areia-types";
import type { SocialFeedPostDto } from "@/actions/areia-social";
import type { DuplaSummaryDto } from "@/actions/areia-dupla";
import { SAND_SPORT_LABELS } from "@/core/areia/types";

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

export function EuEditorialProfile({
  data,
  dupla,
  avatarUrl,
  ownPosts,
  friendsCount,
  onBackToFeed,
  onOpenGames,
  onOpenParcerias,
  onOpenProgress,
  onQuickPublish,
}: {
  data: AreiaEuSnapshot;
  dupla: DuplaSummaryDto;
  avatarUrl?: string;
  ownPosts: SocialFeedPostDto[];
  friendsCount: number;
  onBackToFeed: () => void;
  onOpenGames: () => void;
  onOpenParcerias: () => void;
  onOpenProgress: () => void;
  onQuickPublish: () => void;
}) {
  const sportLine = data.sandSports.map((s) => SAND_SPORT_LABELS[s]).join(" · ");
  const bestJumpCm = data.jumpSummary.bestCm;
  const daysUntil = data.daysUntilChampionship;

  return (
    <div className="flex flex-col gap-4">
      {/* Navegação superior */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToFeed}
          className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Feed</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGames}
            className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground cursor-pointer"
          >
            Registrar jogo
          </button>
          <button
            type="button"
            onClick={onQuickPublish}
            className="btn btn-primary h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus size={14} />
            <span>Postar</span>
          </button>
        </div>
      </div>

      {/* Hero Editorial Imersivo (Refs 3 & 4 — Light Sand & Dark Midnight) */}
      <section className="rounded-3xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-md)]">
        <div className="relative h-36 sm:h-44 bg-gradient-to-br from-noite via-grafite to-profundo overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(199,227,91,0.28),transparent_55%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface via-surface/70 to-transparent"
          />
          <div className="relative z-10 p-4 flex items-start justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-noite/55 backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.16em] text-osso border border-white/10">
              Selye Areia
            </span>
            {data.habitTrackerEnabled && (
              <span className="px-2.5 py-1 rounded-full bg-lima/25 backdrop-blur-md text-[10px] font-bold text-lima border border-lima/40 t-data">
                Vitalidade {data.vitality.score}
              </span>
            )}
          </div>
        </div>

        <div className="px-5 pb-6 -mt-12 relative z-10 flex flex-col items-center text-center">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={data.userName}
              className="w-24 h-24 rounded-full object-cover ring-4 ring-surface shadow-[var(--shadow-md)] bg-background"
            />
          ) : (
            <span className="w-24 h-24 rounded-full ring-4 ring-surface bg-lima text-grafite text-3xl font-extrabold flex items-center justify-center shadow-[var(--shadow-md)]">
              {getInitials(data.userName)}
            </span>
          )}

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-3 leading-tight">
            {data.userName}
          </h1>

          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted mt-1">
            {sportLine}
            {dupla.partner ? ` · DUPLA COM ${dupla.partner.partnerFirstName.toUpperCase()}` : ""}
            {` · ${data.consistency.activeDaysInYear} DIAS ATIVOS`}
          </p>

          <p className="text-xs sm:text-sm text-foreground/80 max-w-sm mt-2.5 leading-relaxed">
            {data.bio?.trim() ||
              (data.championshipTitle
                ? `Em preparação para ${data.championshipTitle}. ${data.weeklyLoadLabel}.`
                : `Pronto pro game. ${data.weeklyLoadLabel}.`)}
          </p>
        </div>
      </section>

      {/* 4 Bento Highlight Cards (Refs 3 & 4) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={onOpenGames}
          className="rounded-2xl border border-line bg-surface hover:border-lima p-3.5 text-left flex flex-col justify-between gap-3 cursor-pointer transition-colors"
        >
          <span className="w-9 h-9 rounded-xl bg-lima/20 text-accent-text flex items-center justify-center">
            <Trophy size={16} />
          </span>
          <div className="flex items-end justify-between gap-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">Meus Jogos</p>
              <p className="text-[11px] text-muted t-data">{data.matches.length} registros</p>
            </div>
            <ChevronRight size={14} className="text-muted shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenParcerias}
          className="rounded-2xl border border-line bg-surface hover:border-lima p-3.5 text-left flex flex-col justify-between gap-3 cursor-pointer transition-colors"
        >
          <span className="w-9 h-9 rounded-xl bg-foreground/[0.06] text-foreground flex items-center justify-center">
            <Users size={16} />
          </span>
          <div className="flex items-end justify-between gap-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">Parcerias</p>
              <p className="text-[11px] text-muted t-data">
                {friendsCount + (dupla.partner ? 1 : 0)} conexões
              </p>
            </div>
            <ChevronRight size={14} className="text-muted shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenProgress}
          className="rounded-2xl border border-line bg-surface hover:border-lima p-3.5 text-left flex flex-col justify-between gap-3 cursor-pointer transition-colors"
        >
          <span className="w-9 h-9 rounded-xl bg-foreground/[0.06] text-foreground flex items-center justify-center">
            <TrendingUp size={16} />
          </span>
          <div className="flex items-end justify-between gap-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">Progresso</p>
              <p className="text-[11px] text-muted t-data">
                {bestJumpCm ? `${bestJumpCm} cm` : `${data.consistency.activeDaysInYear}/365d`}
              </p>
            </div>
            <ChevronRight size={14} className="text-muted shrink-0" />
          </div>
        </button>

        <Link
          href="/plano"
          className="rounded-2xl border border-line bg-surface hover:border-lima p-3.5 text-left flex flex-col justify-between gap-3 transition-colors"
        >
          <span className="w-9 h-9 rounded-xl bg-foreground/[0.06] text-foreground flex items-center justify-center">
            <Dumbbell size={16} />
          </span>
          <div className="flex items-end justify-between gap-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">Meu Plano</p>
              <p className="text-[11px] text-muted truncate">
                {daysUntil !== null && daysUntil > 0 ? `Faltam ${daysUntil}d` : "Ver ciclo"}
              </p>
            </div>
            <ChevronRight size={14} className="text-muted shrink-0" />
          </div>
        </Link>
      </section>

      {/* Card Featured Editorial (Refs 3 & 4) */}
      <section className="rounded-3xl bg-noite text-osso border border-white/10 p-5 flex items-center justify-between gap-4 shadow-[var(--shadow-md)]">
        <div className="min-w-0 flex flex-col gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-lima">
            Em destaque
          </span>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug truncate">
            {data.championshipTitle || "Seu próximo campeonato"}
          </h2>
          <p className="text-xs text-nevoa">
            {daysUntil !== null && daysUntil > 0
              ? `Faltam ${daysUntil} dias · ${data.weeklyStreak} sem. de consistência.`
              : `${data.consistency.activeDaysInYear} dias ativos no ano · ${data.weeklyLoadLabel}.`}
          </p>
          <div className="pt-1">
            <Link
              href={data.championshipTitle ? "/plano" : "/onboarding"}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-osso text-grafite text-xs font-bold hover:bg-lima transition-colors"
            >
              <span>{data.championshipTitle ? "Abrir plano" : "Definir meta"}</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        <div className="text-right shrink-0 hidden sm:flex flex-col items-end">
          <span className="t-data text-4xl font-bold text-lima leading-none">
            {daysUntil !== null && daysUntil > 0 ? daysUntil : data.consistency.activeDaysInYear}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-nevoa mt-1">
            {daysUntil !== null && daysUntil > 0 ? "dias" : "ativos"}
          </span>
        </div>
      </section>

      {/* Vitrine: Últimas Publicações do Atleta */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="text-sm font-bold text-foreground">Minhas publicações</h3>
          <button
            type="button"
            onClick={onBackToFeed}
            className="text-xs font-semibold text-accent-text hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            <span>Ver feed</span>
            <ArrowRight size={12} />
          </button>
        </div>

        {ownPosts.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-5 text-center text-xs text-muted">
            Você ainda não publicou nada. Compartilhe seu próximo treino ou resultado!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ownPosts.slice(0, 4).map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={onBackToFeed}
                className="rounded-2xl border border-line bg-surface hover:border-lima overflow-hidden text-left flex flex-col cursor-pointer transition-colors"
              >
                {post.mediaUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.mediaUrl} alt="Publicação" className="w-full h-28 object-cover" />
                )}
                <div className="p-3 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-foreground line-clamp-2">
                    {post.text || post.activityTitle || "Atividade registrada"}
                  </p>
                  <ArrowRight size={13} className="text-muted shrink-0" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
