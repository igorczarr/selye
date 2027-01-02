"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Dumbbell,
  Flag,
  MessageCircle,
  Send,
  Share2,
} from "lucide-react";
import {
  addTurmaComment,
  publishTurmaSocialPost,
  type ShareableSessionDto,
  type SocialFeedPostDto,
  type SocialGroupDto,
} from "@/actions/areia-social";
import { toggleCourtReaction } from "@/actions/areia-turma";
import {
  COURT_REACTION_LABELS,
  CT_POST_KIND_LABELS,
  type CourtReactionCode,
} from "@/core/areia/types";
import {
  compressImageToJpegDataUrl,
  generateAndShareActivityCard,
} from "@/components/areia/share-activity-card";

export function TurmaFeedTab({
  currentUserId,
  currentUserName,
  groups,
  posts,
  recentSessions,
  activeDaysInYear,
  totalDaysInYear,
  onOpenModeration,
  onFeedback,
}: {
  currentUserId: string;
  currentUserName: string;
  groups: SocialGroupDto[];
  posts: SocialFeedPostDto[];
  recentSessions: ShareableSessionDto[];
  activeDaysInYear: number;
  totalDaysInYear: number;
  onOpenModeration: (post: { id: string; authorId: string; authorName: string }) => void;
  onFeedback: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filter, setFilter] = useState<"all" | "activity" | "ct">("all");
  const [postText, setPostText] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState<string>(groups[0]?.id ?? "");
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [mediaDataUrl, setMediaDataUrl] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToJpegDataUrl(file);
    if (!compressed) {
      onFeedback("Não foi possível processar esta imagem.");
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
        onFeedback(res.error);
        return;
      }
      setPostText("");
      setSelectedSessionId("");
      setMediaDataUrl(null);
      onFeedback("Publicado na Turma!");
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
    const text = commentDraft.trim();
    if (!text) return;
    startTransition(async () => {
      const res = await addTurmaComment({ postId, text });
      if (!res.ok) {
        onFeedback(res.error);
        return;
      }
      setCommentDraft("");
      router.refresh();
    });
  };

  const handleShareExternal = async (post: SocialFeedPostDto) => {
    const result = await generateAndShareActivityCard({
      athleteName: post.authorName || currentUserName,
      badge: post.teamName ?? "Turma Selye",
      activityTitle: post.activityTitle ?? (post.text.split("\n")[0] || "Check-in do dia"),
      headline: post.activityTitle ? post.text.slice(0, 56) : "Pronto pro game!",
      durationMinutes: post.activityDurationMin,
      activeDaysInYear,
      totalDaysInYear,
      photoUrl: post.mediaUrl,
    });
    onFeedback(result === "shared" ? "Card compartilhado!" : "Card PNG salvo e texto copiado.");
  };

  const visible = posts.filter((p) => {
    if (filter === "activity") return p.postType === "activity_checkin" || Boolean(p.activityTitle);
    if (filter === "ct") return p.postType === "ct_workout" || p.postType === "ct_notice" || p.postType === "ct_challenge";
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Compositor social estilo X + GymRats */}
      <section className="card p-4 flex flex-col gap-3">
        <textarea
          value={postText}
          onChange={(e) => setPostText(e.target.value)}
          rows={2}
          placeholder="Compartilhe seu treino, jogo ou resenha com a turma..."
          className="p-3 rounded-2xl border border-line bg-background text-base text-foreground resize-none"
        />

        {mediaDataUrl && (
          <div className="relative rounded-2xl overflow-hidden border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaDataUrl} alt="Prévia da foto" className="w-full max-h-56 object-cover" />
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
            className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
          >
            <option value="">Anexar atividade recente (opcional)</option>
            {recentSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} · {s.durationMinutes}m ({s.dateStr})
              </option>
            ))}
          </select>

          {groups.length > 0 && (
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
            >
              <option value="">Meus grupos / amigos</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <label className="h-9 px-3 rounded-full border border-line bg-surface text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer hover:border-lima">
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
            <span>{isPending ? "Postando..." : "Postar"}</span>
          </button>
        </div>
      </section>

      {/* Filtros rápidos */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            { id: "all", label: "Tudo" },
            { id: "activity", label: "Atividades" },
            { id: "ct", label: "Mural do CT" },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`h-8 px-3 rounded-full border text-xs font-semibold shrink-0 cursor-pointer ${
              filter === f.id ? "border-lima bg-lima/15 text-foreground" : "border-line bg-surface text-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Feed */}
      {visible.length === 0 ? (
        <p className="card p-6 text-sm text-muted text-center">
          Nenhum post por aqui ainda. Registre sua atividade ou chame seus amigos!
        </p>
      ) : (
        visible.map((post) => {
          const isCtType =
            post.postType === "ct_workout" ||
            post.postType === "ct_notice" ||
            post.postType === "ct_challenge";
          const commentsExpanded = openCommentsId === post.id;

          return (
            <article key={post.id} className="card p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-foreground">{post.authorName}</span>
                    {post.teamName && (
                      <span className="px-2 py-0.5 rounded-full bg-foreground/[0.06] text-[10px] font-semibold text-muted">
                        {post.teamName}
                      </span>
                    )}
                    {isCtType && (
                      <span className="px-2 py-0.5 rounded-full bg-lima/20 text-accent-text text-[10px] font-bold uppercase">
                        {CT_POST_KIND_LABELS[post.postType as "ct_workout" | "ct_notice" | "ct_challenge"]}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-muted">
                    {new Date(post.createdAt).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                {post.authorId !== currentUserId && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenModeration({
                        id: post.id,
                        authorId: post.authorId,
                        authorName: post.authorName,
                      })
                    }
                    aria-label="Denunciar ou bloquear"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-foreground hover:bg-foreground/5 cursor-pointer shrink-0"
                  >
                    <Flag size={14} />
                  </button>
                )}
              </div>

              {post.activityTitle && (
                <div className="rounded-2xl border border-lima/40 bg-lima/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Dumbbell size={15} className="text-accent-text shrink-0" />
                    <span className="text-xs font-bold text-foreground truncate">{post.activityTitle}</span>
                  </div>
                  {post.activityDurationMin && (
                    <span className="t-data text-[11px] font-semibold text-accent-text shrink-0">
                      {post.activityDurationMin} min
                    </span>
                  )}
                </div>
              )}

              {post.text && (
                <p className="text-sm text-foreground whitespace-pre-line leading-relaxed">
                  {post.text}
                </p>
              )}

              {post.mediaUrl && (
                <div className="rounded-2xl overflow-hidden border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.mediaUrl} alt="Foto da atividade" className="w-full max-h-[340px] object-cover" />
                </div>
              )}

              {/* Ações: Reações + Comentar + Compartilhar fora */}
              <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(["bora", "voou", "tamo_junto"] as const).map((code) => {
                    const active = post.myReaction === code;
                    const count = post.reactions[code];
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleReaction(post.id, code)}
                        className={`h-8 px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          active ? "border-lima bg-lima text-grafite" : "border-line bg-surface text-foreground hover:border-lima"
                        }`}
                      >
                        <span>{COURT_REACTION_LABELS[code]}</span>
                        {count > 0 && <span className="t-data text-[11px]">{count}</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOpenCommentsId(commentsExpanded ? null : post.id)}
                    className="h-8 px-2.5 rounded-full border border-line text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageCircle size={13} />
                    <span className="t-data">{post.comments.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareExternal(post)}
                    title="Compartilhar fora (WhatsApp, Instagram, Telegram, X)"
                    className="h-8 px-2.5 rounded-full border border-line text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 size={13} />
                    <span className="hidden sm:inline">Compartilhar</span>
                  </button>
                </div>
              </div>

              {commentsExpanded && (
                <div className="border-t border-line pt-3 flex flex-col gap-2.5">
                  {post.comments.map((c) => (
                    <div key={c.id} className="rounded-xl bg-foreground/[0.03] px-3 py-2 text-xs">
                      <span className="font-bold text-foreground">{c.authorName}: </span>
                      <span className="text-foreground/90">{c.text}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleComment(post.id);
                      }}
                      placeholder="Responder..."
                      className="h-9 px-3 rounded-full border border-line bg-background text-base sm:text-xs text-foreground flex-1 min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => handleComment(post.id)}
                      disabled={isPending}
                      className="h-9 px-3.5 rounded-full bg-lima text-grafite text-xs font-bold cursor-pointer shrink-0"
                    >
                      Enviar
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}
