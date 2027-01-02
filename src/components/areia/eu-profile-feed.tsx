"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Dumbbell, MessageCircle, Send, Share2, Users } from "lucide-react";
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

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || "AT";
}

export function EuProfileFeed({
  currentUserName,
  dupla,
  friends,
  groups,
  posts,
  recentSessions,
  activeDaysInYear,
  totalDaysInYear,
  onOpenParcerias,
  composerFocusRef,
}: {
  currentUserName: string;
  dupla: DuplaSummaryDto;
  friends: FriendAthleteDto[];
  groups: SocialGroupDto[];
  posts: SocialFeedPostDto[];
  recentSessions: ShareableSessionDto[];
  activeDaysInYear: number;
  totalDaysInYear: number;
  onOpenParcerias: () => void;
  composerFocusRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [postText, setPostText] = useState("");
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [mediaDataUrl, setMediaDataUrl] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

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
      notify("Publicado no seu perfil!");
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
        notify(res.error);
        return;
      }
      setCommentDraft("");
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

  return (
    <div className="flex flex-col gap-4">
      {/* Compositor estilo Facebook */}
      <section className="card p-4 flex flex-col gap-3">
        <div className="flex items-start gap-2.5">
          <span className="w-9 h-9 rounded-full bg-lima/25 text-accent-text text-xs font-bold flex items-center justify-center shrink-0">
            {getInitials(currentUserName)}
          </span>
          <textarea
            ref={composerFocusRef}
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            rows={2}
            placeholder="No que você está jogando hoje? Conte um resultado, nova parceria ou treino..."
            className="flex-1 p-3 rounded-2xl border border-line bg-background text-base sm:text-sm text-foreground resize-none"
          />
        </div>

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
            <option value="">Anexar jogo / treino recente</option>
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
            <option value="">Meu perfil e amigos</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                Compartilhar em {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-line">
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
            <span>{isPending ? "Publicando..." : "Publicar"}</span>
          </button>
        </div>

        {feedback && (
          <p className="text-xs font-semibold text-accent-text">{feedback}</p>
        )}
      </section>

      {/* Faixa de novas parcerias */}
      <section className="card p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
            <Users size={14} className="text-accent-text" />
            <span>Parcerias</span>
          </span>
          <button
            type="button"
            onClick={onOpenParcerias}
            className="text-[11px] font-semibold text-accent-text hover:underline cursor-pointer"
          >
            Ver todas ({friends.length + (dupla.partner ? 1 : 0)})
          </button>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {dupla.partner && (
            <div className="min-w-[88px] rounded-2xl border border-lima/50 bg-lima/10 p-2.5 flex flex-col items-center gap-1.5 text-center shrink-0">
              <span className="w-10 h-10 rounded-full bg-lima text-grafite text-xs font-bold flex items-center justify-center">
                {getInitials(dupla.partner.partnerFirstName)}
              </span>
              <span className="text-[11px] font-bold text-foreground truncate w-full">
                {dupla.partner.partnerFirstName}
              </span>
              <span className="text-[9px] uppercase font-bold text-accent-text">Dupla</span>
            </div>
          )}
          {friends.slice(0, 8).map((f) => (
            <div key={f.id} className="min-w-[88px] rounded-2xl border border-line bg-surface p-2.5 flex flex-col items-center gap-1.5 text-center shrink-0">
              <span className="w-10 h-10 rounded-full bg-foreground/[0.08] text-foreground text-xs font-bold flex items-center justify-center">
                {getInitials(f.name)}
              </span>
              <span className="text-[11px] font-semibold text-foreground truncate w-full">
                {f.name.split(/\s+/)[0]}
              </span>
              <span className="text-[9px] text-muted truncate w-full">@{f.username}</span>
            </div>
          ))}
          {!dupla.partner && friends.length === 0 && (
            <p className="text-xs text-muted py-1">
              Adicione sua dupla e parceiros de quadra na aba Parcerias.
            </p>
          )}
        </div>
      </section>

      {/* Linha do tempo da comunidade */}
      {posts.length === 0 ? (
        <p className="card p-6 text-sm text-muted text-center">
          Nenhuma publicação ainda. Compartilhe seu primeiro resultado ou parceria acima!
        </p>
      ) : (
        posts.map((post) => {
          const expanded = openCommentsId === post.id;
          return (
            <article key={post.id} className="card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-foreground/[0.08] text-foreground text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(post.authorName)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground">{post.authorName}</span>
                      {post.teamName && (
                        <span className="px-2 py-0.5 rounded-full bg-foreground/[0.06] text-[10px] font-semibold text-muted">
                          {post.teamName}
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
                </div>
              </div>

              {post.activityTitle && (
                <div className="rounded-2xl border border-lima/40 bg-lima/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground min-w-0">
                    <Dumbbell size={14} className="text-accent-text shrink-0" />
                    <span className="truncate">{post.activityTitle}</span>
                  </span>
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
                  <img src={post.mediaUrl} alt="Foto da publicação" className="w-full max-h-[340px] object-cover" />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-line">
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
                    onClick={() => setOpenCommentsId(expanded ? null : post.id)}
                    className="h-8 px-2.5 rounded-full border border-line text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageCircle size={13} />
                    <span className="t-data">{post.comments.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareExternal(post)}
                    className="h-8 px-2.5 rounded-full border border-line text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 size={13} />
                  </button>
                </div>
              </div>

              {expanded && (
                <div className="border-t border-line pt-2.5 flex flex-col gap-2">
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
                      placeholder="Comentar..."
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
