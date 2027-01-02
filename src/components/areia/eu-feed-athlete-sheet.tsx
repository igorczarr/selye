"use client";

import Link from "next/link";
import type { FriendAthleteDto } from "@/actions/areia-friends";
import type { SocialFeedPostDto } from "@/actions/areia-social";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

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

export function formatFeedRelativeTime(iso: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `${diffD}d`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function EuFeedAthleteSheet({
  athlete,
  posts,
  onClose,
  onFilterFollowing,
}: {
  athlete: FriendAthleteDto | null;
  posts: SocialFeedPostDto[];
  onClose: () => void;
  onFilterFollowing: () => void;
}) {
  return (
    <MobileBottomSheet
      open={Boolean(athlete)}
      onClose={onClose}
      title={athlete ? athlete.name : "Atleta"}
      accent="lima"
    >
      {athlete && (
        <div className="p-4 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="w-14 h-14 rounded-full bg-lima/25 text-accent-text text-lg font-extrabold flex items-center justify-center shrink-0">
              {getInitials(athlete.name)}
            </span>
            <div className="min-w-0">
              <p className="text-base font-bold text-foreground truncate">{athlete.name}</p>
              <p className="text-xs text-muted">@{athlete.username}</p>
            </div>
          </div>

          {posts.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Atividade recente
              </p>
              {posts.map((p) => (
                <div key={p.id} className="rounded-2xl border border-line bg-surface p-3 text-xs">
                  <p className="text-foreground font-medium line-clamp-2">
                    {p.text || p.activityTitle || "Publicação"}
                  </p>
                  <p className="text-[10px] text-muted mt-1">
                    {formatFeedRelativeTime(p.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted rounded-2xl border border-line bg-surface p-3">
              Ainda sem publicações visíveis para seguidores.
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/comunidade/atletas"
              onClick={onClose}
              className="h-10 rounded-full border border-line text-xs font-semibold text-foreground inline-flex items-center justify-center"
            >
              Ver comunidade
            </Link>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFilterFollowing();
              }}
              className="h-10 rounded-full bg-lima text-grafite text-xs font-bold cursor-pointer"
            >
              Filtrar no feed
            </button>
          </div>
        </div>
      )}
    </MobileBottomSheet>
  );
}
