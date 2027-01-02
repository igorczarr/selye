"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Dumbbell,
  Flame,
  MessageCircle,
  Plus,
  Send,
  Share2,
  UserRound,
  X,
} from "lucide-react";
import {
  addTurmaComment,
  publishTurmaSocialPost,
  type ShareableSessionDto,
  type SocialFeedPostDto,
  type SocialGroupDto,
} from "@/actions/areia-social";
import type { FriendAthleteDto } from "@/actions/areia-friends";
import type { DuplaSummaryDto } from "@/actions/areia-dupla";
import { toggleCourtReaction } from "@/actions/areia-turma";
import { COURT_REACTION_LABELS, type CourtReactionCode } from "@/core/areia/types";
import {
  compressImageToJpegDataUrl,
  generateAndShareActivityCard,
} from "@/components/areia/share-activity-card";
import {
  EuFeedAthleteSheet,
  formatFeedRelativeTime,
} from "@/components/areia/eu-feed-athlete-sheet";

type FeedFilter = "para_voce" | "seguindo" | "jogos";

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

export function EuNewsFeed({
  currentUserName,
  currentUserUsername,
  currentUserAvatarUrl,
  dupla,
  friends,
  groups,
  posts,
  recentSessions,
  activeDaysInYear,
  totalDaysInYear,
  onOpenMyProfile,
  onOpenParcerias,
  composerOpenInitial = false,
}: {
  currentUserName: string;
  currentUserUsername: string | null;
  currentUserAvatarUrl?: string;
  dupla: DuplaSummaryDto;
  friends: FriendAthleteDto[];
  groups: SocialGroupDto[];
  posts: SocialFeedPostDto[];
  recentSessions: ShareableSessionDto[];
  activeDaysInYear: number;
  totalDaysInYear: number;
  onOpenMyProfile: () => void;
  onOpenParcerias: () => void;
  composerOpenInitial?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filter, setFilter] = useState<FeedFilter>("para_voce");
  const [composerOpen, setComposerOpen] = useState(composerOpenInitial);
  const [selectedAthlete, setSelectedAthlete] = useState<FriendAthleteDto | null>(null);
  const [postText, setPostText] = useState("");
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [mediaDataUrl, setMediaDataUrl] = useState<string | null>(null);
  const [commentDraftByPost, setCommentDraftByPost] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const filteredPosts = posts.filter((p) => {
    if (filter === "seguindo") {
      return p.isFromFollowed || (dupla.partner && p.authorId === dupla.partner.partnerUserId);
    }
    if (filter === "jogos") {
      return p.postType === "activity_checkin" || Boolean(p.activityTitle);
    }
    return true;
  });

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToJpegDataUrl(file);
    if (!compressed) {
      notify("Não foi possível processar a imagem.");
      return;
    }
    setMediaDataUrl(compressed);
  };

  const handlePublish = () => {
    startTransition(async () => {
      const res = await publishTurmaSocialPost({
        teamId: selectedTeamId || null,
        text: postText,
        sessionId: selectedSessionId || null,
        mediaDataUrl,
        postType: selectedSessionId ? "activity_checkin" : "social_post",
      });
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setPostText("");
      setSelectedSessionId("");
      setMediaDataUrl(null);
      setComposerOpen(false);
      notify("Publicado no feed!");
      router.refresh();
    });
  };

  const handleReaction = (postId: string, code: CourtReactionCode) => {
    startTransition(async () => {
      await toggleCourtReaction(postId, code);
      router.refresh();
    });
  };

  const handleComment = (postId: string) => {
    const text = (commentDraftByPost[postId] ?? "").trim();
    if (!text) return;
    startTransition(async () => {
      const res = await addTurmaComment({ postId, text });
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setCommentDraftByPost((prev) => ({ ...prev, [postId]: "" }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
      router.refresh();
    });
  };

  const handleShareExternal = async (post: SocialFeedPostDto) => {
    const result = await generateAndShareActivityCard({
      athleteName: post.authorName || currentUserName,
      badge: post.teamName ?? "Selye Areia",
      activityTitle: post.activityTitle ?? (post.text.split("\n")[0] || "Publicação"),
      headline: post.activityTitle ? post.text.slice(0, 56) : "Pronto pro game!",
      durationMinutes: post.activityDurationMin,
      activeDaysInYear,
      totalDaysInYear,
      photoUrl: post.mediaUrl,
    });
    notify(result === "shared" ? "Card compartilhado!" : "Card PNG salvo.");
  };

  const selectedAthletePosts = selectedAthlete
    ? posts.filter((p) => p.authorId === selectedAthlete.id).slice(0, 4)
    : [];

  return (
    <div className="flex flex-col gap-4">
      {/* Top Identity Bar (Refs 1 & 2) */}
      <header className="flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onOpenMyProfile}
          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
        >
          {currentUserAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentUserAvatarUrl}
              alt={currentUserName}
              className="w-10 h-10 rounded-full object-cover ring-2 ring-lima/60 shrink-0"
            />
          ) : (
            <span className="w-10 h-10 rounded-full bg-lima text-grafite text-xs font-extrabold flex items-center justify-center shrink-0">
              {getInitials(currentUserName)}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground truncate group-hover:text-accent-text transition-colors">
              {currentUserName}
            </p>
            <p className="text-[11px] text-muted truncate">
              {currentUserUsername ? `@${currentUserUsername}` : "Atleta Selye"}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMyProfile}
            className="h-9 px-3 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserRound size={13} className="text-accent-text" />
            <span>Meu Perfil</span>
          </button>
          <button
            type="button"
            onClick={() => setComposerOpen((prev) => !prev)}
            aria-label="Nova publicação"
            className="w-9 h-9 rounded-full bg-lima text-grafite flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
          >
            {composerOpen ? <X size={16} strokeWidth={2.4} /> : <Plus size={17} strokeWidth={2.5} />}
          </button>
        </div>
      </header>

      {/* Rail Horizontal de Avatares (Você + Dupla + Amigos seguidos) */}
      <div className="flex items-start gap-3 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 cursor-pointer group"
        >
          <span className="relative w-14 h-14 rounded-2xl border border-dashed border-muted/50 bg-surface flex items-center justify-center group-hover:border-lima transition-colors">
            <Plus size={20} className="text-foreground" />
          </span>
          <span className="text-[10px] font-semibold text-muted truncate w-full text-center">
            Publicar
          </span>
        </button>

        {dupla.partner && (
          <button
            type="button"
            onClick={() => {
              const matchFriend = friends.find((f) => f.id === dupla.partner?.partnerUserId);
              if (matchFriend) {
                setSelectedAthlete(matchFriend);
              } else {
                onOpenParcerias();
              }
            }}
            className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 cursor-pointer"
          >
            <span className="w-14 h-14 rounded-2xl p-[2px] bg-gradient-to-br from-lima to-profundo">
              <span className="w-full h-full rounded-[14px] bg-noite text-lima text-sm font-extrabold flex items-center justify-center">
                {getInitials(dupla.partner.partnerFirstName)}
              </span>
            </span>
            <span className="text-[10px] font-bold text-foreground truncate w-full text-center">
              {dupla.partner.partnerFirstName}
            </span>
          </button>
        )}

        {friends.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSelectedAthlete(f)}
            className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 cursor-pointer group"
          >
            <span className="w-14 h-14 rounded-2xl border border-line bg-surface p-[2px] group-hover:border-lima transition-colors">
              <span className="w-full h-full rounded-[13px] bg-foreground/[0.06] text-foreground text-sm font-bold flex items-center justify-center">
                {getInitials(f.name)}
              </span>
            </span>
            <span className="text-[10px] font-medium text-muted truncate w-full text-center">
              @{f.username}
            </span>
          </button>
        ))}

        {!dupla.partner && friends.length === 0 && (
          <button
            type="button"
            onClick={onOpenParcerias}
            className="h-14 px-4 rounded-2xl border border-line bg-surface text-xs font-semibold text-muted hover:text-foreground hover:border-lima shrink-0 cursor-pointer"
          >
            + Encontrar amigos
          </button>
        )}
      </div>

      {/* Compositor expansível limpo */}
      {composerOpen && (
        <section className="rounded-3xl border border-lima/45 bg-surface p-4 flex flex-col gap-3 shadow-[var(--shadow-sm)]">
          <textarea
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            rows={2}
            placeholder="Conte seu treino, resultado, foto da quadra ou parceria..."
            className="w-full p-3 rounded-2xl border border-line bg-background text-base sm:text-sm text-foreground resize-none"
          />

          {mediaDataUrl && (
            <div className="relative rounded-2xl overflow-hidden border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaDataUrl} alt="Prévia" className="w-full max-h-56 object-cover" />
              <button
                type="button"
                onClick={() => setMediaDataUrl(null)}
                className="absolute top-2 right-2 h-7 px-2.5 rounded-full bg-noite/85 text-white text-[11px] font-bold cursor-pointer"
              >
                Remover
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="h-9 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
            >
              <option value="">Anexar treino / jogo recente</option>
              {recentSessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} · {s.durationMinutes}m ({s.dateStr})
                </option>
              ))}
            </select>

            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="h-9 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
            >
              <option value="">Seguidores e meu perfil</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  Grupo: {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-line">
            <label className="h-9 px-3 rounded-full border border-line bg-background text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer hover:border-lima">
              <Camera size={14} />
              <span>Foto</span>
              <input type="file" accept="image/*" onChange={handlePhotoPick} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handlePublish}
              disabled={isPending}
              className="btn btn-primary h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Send size={13} />
              <span>{isPending ? "Publicando..." : "Publicar"}</span>
            </button>
          </div>
        </section>
      )}

      {/* Pílulas de Filtro (Refs 1 & 2) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        {(
          [
            { id: "para_voce", label: "Para você" },
            { id: "seguindo", label: "Seguindo" },
            { id: "jogos", label: "Jogos & Treinos" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
              filter === item.id
                ? "bg-foreground text-background"
                : "border border-line bg-surface text-muted hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenParcerias}
          className="h-9 px-4 rounded-full border border-line bg-surface text-xs font-semibold text-muted hover:text-foreground whitespace-nowrap cursor-pointer shrink-0"
        >
          Parcerias
        </button>
      </div>

      {feedback && (
        <p className="rounded-2xl border border-lima/45 bg-lima/10 px-4 py-2 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {/* Cards Editoriais do Feed */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-6 text-center flex flex-col items-center gap-3">
          <Flame size={22} className="text-muted" />
          <p className="text-sm font-semibold text-foreground">
            {filter === "seguindo"
              ? "Nenhuma publicação de quem você segue ainda."
              : "Seu feed está silencioso por enquanto."}
          </p>
          <p className="text-xs text-muted max-w-xs">
            Siga parceiros na aba Parcerias ou compartilhe seu treino de hoje para movimentar a quadra.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="btn btn-primary h-9 px-4 rounded-full text-xs font-bold"
            >
              Publicar agora
            </button>
            <button
              type="button"
              onClick={onOpenParcerias}
              className="h-9 px-4 rounded-full border border-line text-xs font-semibold text-foreground cursor-pointer"
            >
              Encontrar amigos
            </button>
          </div>
        </div>
      ) : (
        filteredPosts.map((post) => {
          const isExpanded = Boolean(expandedComments[post.id]);
          const commentDraft = commentDraftByPost[post.id] ?? "";
          return (
            <article
              key={post.id}
              className="rounded-3xl border border-line bg-surface p-4 flex flex-col gap-3 shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-foreground/[0.08] text-foreground text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(post.authorName)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-foreground truncate">
                        {post.authorName}
                      </span>
                      {post.authorUsername && (
                        <span className="text-[11px] text-muted truncate">
                          @{post.authorUsername}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span>{formatFeedRelativeTime(post.createdAt)}</span>
                      {post.teamName && (
                        <>
                          <span>·</span>
                          <span className="text-accent-text font-medium truncate">
                            {post.teamName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleShareExternal(post)}
                  aria-label="Compartilhar card"
                  className="w-8 h-8 rounded-full border border-line text-muted hover:text-foreground inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Share2 size={13} />
                </button>
              </div>

              {post.text && (
                <p className="text-sm text-foreground whitespace-pre-line leading-relaxed">
                  {post.text}
                </p>
              )}

              {post.activityTitle && (
                <div className="rounded-2xl border border-lima/40 bg-lima/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground min-w-0">
                    <Dumbbell size={14} className="text-accent-text shrink-0" />
                    <span className="truncate">{post.activityTitle}</span>
                  </span>
                  {post.activityDurationMin && (
                    <span className="t-data text-[11px] font-bold text-accent-text shrink-0">
                      {post.activityDurationMin} min
                    </span>
                  )}
                </div>
              )}

              {post.mediaUrl && (
                <div className="rounded-2xl overflow-hidden border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.mediaUrl}
                    alt="Mídia da publicação"
                    className="w-full max-h-[360px] object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(["bora", "voou", "tamo_junto"] as const).map((code) => {
                    const active = post.myReaction === code;
                    const count = post.reactions[code];
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleReaction(post.id, code)}
                        className={`h-8 px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          active
                            ? "border-lima bg-lima text-grafite"
                            : "border-line bg-background text-foreground hover:border-lima"
                        }`}
                      >
                        <span>{COURT_REACTION_LABELS[code]}</span>
                        {count > 0 && <span className="t-data text-[11px]">{count}</span>}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                  }
                  className="h-8 px-2.5 rounded-full border border-line text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                >
                  <MessageCircle size={13} />
                  <span className="t-data">{post.comments.length}</span>
                </button>
              </div>

              {isExpanded && post.comments.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-1">
                  {post.comments.map((c) => (
                    <div key={c.id} className="rounded-xl bg-foreground/[0.035] px-3 py-2 text-xs">
                      <span className="font-bold text-foreground">{c.authorName}: </span>
                      <span className="text-foreground/90">{c.text}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Barra cápsula de comentário rápido (Ref 1) */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) =>
                    setCommentDraftByPost((prev) => ({ ...prev, [post.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleComment(post.id);
                  }}
                  placeholder="Soltar comentário..."
                  className="h-10 px-4 rounded-full border border-line bg-background text-base sm:text-xs text-foreground flex-1 min-w-0"
                />
                {commentDraft.trim() && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleComment(post.id)}
                    className="h-10 px-4 rounded-full bg-lima text-grafite text-xs font-bold cursor-pointer shrink-0"
                  >
                    Enviar
                  </button>
                )}
              </div>
            </article>
          );
        })
      )}

      <EuFeedAthleteSheet
        athlete={selectedAthlete}
        posts={selectedAthletePosts}
        onClose={() => setSelectedAthlete(null)}
        onFilterFollowing={() => setFilter("seguindo")}
      />
    </div>
  );
}
