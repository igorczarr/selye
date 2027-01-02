"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Search, UserCheck, UserPlus } from "lucide-react";
import {
  toggleFollowAthlete,
  type FriendAthleteDto,
} from "@/actions/areia-friends";
import { sendPartnerNudgeAction } from "@/actions/areia-notifications";
import {
  PARTNER_NUDGE_PRESETS,
  type PartnerNudgeCode,
} from "@/core/areia/sand-notifications";

export function TurmaFriendsSection({
  friends,
  discover,
  onFeedback,
}: {
  friends: FriendAthleteDto[];
  discover: FriendAthleteDto[];
  onFeedback: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [nudgeTarget, setNudgeTarget] = useState<FriendAthleteDto | null>(null);

  const q = query.trim().toLowerCase();
  const match = (a: FriendAthleteDto) =>
    !q || a.name.toLowerCase().includes(q) || a.username.toLowerCase().includes(q);

  const visibleFriends = friends.filter(match);
  const visibleDiscover = discover.filter(match).slice(0, 12);

  const handleToggleFollow = (a: FriendAthleteDto) => {
    startTransition(async () => {
      const res = await toggleFollowAthlete(a.id);
      if (res.ok) {
        onFeedback(res.isFollowing ? `Você segue ${a.name}.` : `Deixou de seguir ${a.name}.`);
        router.refresh();
      }
    });
  };

  const handleNudge = (a: FriendAthleteDto, code: PartnerNudgeCode) => {
    startTransition(async () => {
      const res = await sendPartnerNudgeAction({ targetUserId: a.id, code });
      if (res.ok) {
        onFeedback(`Toque enviado para ${a.name}!`);
        setNudgeTarget(null);
      }
    });
  };

  const renderRow = (a: FriendAthleteDto) => (
    <div key={a.id} className="flex flex-col gap-2 py-2.5 border-b border-line last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/atleta/${encodeURIComponent(a.username)}`}
          className="flex items-center gap-2.5 min-w-0 hover:opacity-80"
        >
          <span className="w-9 h-9 rounded-full bg-foreground/[0.08] text-foreground text-xs font-bold flex items-center justify-center shrink-0">
            {a.name[0]?.toUpperCase() || "A"}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{a.name}</p>
            <p className="text-[11px] text-muted truncate">
              @{a.username}{a.weeklyStreak > 0 ? ` · ${a.weeklyStreak} sem` : ""}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          {a.isFollowing && (
            <button
              type="button"
              onClick={() => setNudgeTarget(nudgeTarget?.id === a.id ? null : a)}
              title="Mandar toque no push"
              className="w-8 h-8 rounded-full border border-line text-muted hover:text-foreground hover:border-lima flex items-center justify-center cursor-pointer"
            >
              <Bell size={13} />
            </button>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleToggleFollow(a)}
            className={`h-8 px-3 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
              a.isFollowing
                ? "border border-line bg-surface text-foreground"
                : "bg-lima text-grafite"
            }`}
          >
            {a.isFollowing ? <UserCheck size={12} /> : <UserPlus size={12} />}
            <span>{a.isFollowing ? "Seguindo" : "Seguir"}</span>
          </button>
        </div>
      </div>

      {nudgeTarget?.id === a.id && (
        <div className="flex items-center gap-1.5 flex-wrap pl-11">
          {(["paguei_o_meu", "bora_quadra", "desafia_salto"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => handleNudge(a, code)}
              className="h-7 px-2.5 rounded-full border border-lima/50 bg-lima/10 text-[11px] font-semibold text-foreground cursor-pointer"
            >
              {PARTNER_NUDGE_PRESETS[code].shortLabelPt}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section className="card p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-foreground">Rede de amigos</h3>
        <span className="text-[11px] text-muted">{friends.length} conexão(ões)</span>
      </div>

      <div className="relative">
        <Search size={14} className="text-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar atleta por nome ou @..."
          className="w-full h-10 pl-9 pr-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
        />
      </div>

      {visibleFriends.length > 0 && (
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Amigos & Turma
          </span>
          {visibleFriends.map(renderRow)}
        </div>
      )}

      {visibleDiscover.length > 0 && (
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Descobrir atletas
          </span>
          {visibleDiscover.map(renderRow)}
        </div>
      )}

      {visibleFriends.length === 0 && visibleDiscover.length === 0 && (
        <p className="text-xs text-muted py-2">Nenhum atleta encontrado.</p>
      )}
    </section>
  );
}
