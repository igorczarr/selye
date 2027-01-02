"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Dumbbell,
  Flag,
  MessageSquare,
  Pin,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  addTurmaComment,
  sendGroupChatMessage,
  type GroupChatMessageDto,
  type SocialGroupDto,
} from "@/actions/areia-social";
import { publishCtMuralPost, toggleCourtReaction } from "@/actions/areia-turma";
import {
  COURT_REACTION_LABELS,
  CT_POST_KIND_LABELS,
  type CourtReactionCode,
  type CtPostKind,
} from "@/core/areia/types";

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

function formatShortTime(isoStr: string): string {
  return new Date(isoStr).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TurmaThreadRoom({
  currentUserId,
  group,
  messages,
  onBack,
  onCopyInvite,
  copiedCode,
  onOpenModeration,
  onFeedback,
}: {
  currentUserId: string;
  group: SocialGroupDto;
  messages: GroupChatMessageDto[];
  onBack: () => void;
  onCopyInvite: (code: string) => void;
  copiedCode: string | null;
  onOpenModeration: (post: { id: string; authorId: string; authorName: string }) => void;
  onFeedback: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [composerText, setComposerText] = useState("");
  const [coachMode, setCoachMode] = useState<"chat" | CtPostKind>("chat");
  const [coachTitle, setCoachTitle] = useState("");

  const handleSendMain = () => {
    const clean = composerText.trim();
    if (!clean) return;
    startTransition(async () => {
      if (group.isCoach && coachMode !== "chat") {
        const res = await publishCtMuralPost({
          ctId: group.id,
          kind: coachMode,
          title: coachTitle.trim() || CT_POST_KIND_LABELS[coachMode],
          body: clean,
        });
        if (!res.ok) {
          onFeedback(res.error);
          return;
        }
        setCoachTitle("");
        setCoachMode("chat");
        onFeedback("Publicado no Mural!");
      } else {
        const res = await sendGroupChatMessage({ teamId: group.id, text: clean });
        if (!res.ok) {
          onFeedback(res.error);
          return;
        }
      }
      setComposerText("");
      router.refresh();
    });
  };

  const handleReaction = (postId: string, code: CourtReactionCode) => {
    startTransition(async () => {
      await toggleCourtReaction(postId, code);
      router.refresh();
    });
  };

  const handleSendReply = (postId: string) => {
    const clean = replyDraft.trim();
    if (!clean) return;
    startTransition(async () => {
      const res = await addTurmaComment({ postId, text: clean });
      if (!res.ok) {
        onFeedback(res.error);
        return;
      }
      setReplyDraft("");
      router.refresh();
    });
  };

  return (
    <section className="rounded-3xl border border-line bg-surface flex flex-col overflow-hidden min-h-[520px] max-h-[76dvh]">
      {/* Cabeçalho da conversa */}
      <header className="px-3.5 py-3 border-b border-line flex items-center justify-between gap-2 bg-surface/95">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar para conversas"
            className="lg:hidden w-8 h-8 rounded-full flex items-center justify-center text-foreground hover:bg-foreground/5 shrink-0 cursor-pointer"
          >
            <ArrowLeft size={17} />
          </button>
          <span className="w-9 h-9 rounded-full bg-lima/25 text-accent-text text-xs font-bold flex items-center justify-center shrink-0">
            {getInitials(group.name)}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">{group.name}</h2>
            <p className="text-[11px] text-muted truncate">
              {group.kind === "ct" ? "Mural do CT" : group.kind === "dupla" ? "Sua dupla" : "Grupo"} ·{" "}
              {group.membersCount} membro(s)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {group.inviteCode && (
            <button
              type="button"
              onClick={() => onCopyInvite(group.inviteCode!)}
              title="Copiar link de convite"
              className="h-8 px-2.5 rounded-full border border-line text-[11px] font-semibold t-data inline-flex items-center gap-1 cursor-pointer hover:border-lima"
            >
              {copiedCode === group.inviteCode ? <Check size={12} /> : <Copy size={12} />}
              <span className="hidden sm:inline">{group.inviteCode}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => router.refresh()}
            aria-label="Atualizar fio"
            className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-muted hover:text-foreground cursor-pointer"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </header>

      {/* Aviso fixado */}
      {group.pinnedNotice && (
        <div className="px-3.5 py-2 border-b border-lima/35 bg-lima/10 flex items-center gap-2 text-xs text-foreground">
          <Pin size={12} className="text-accent-text shrink-0" />
          <span className="truncate">
            <strong>Fixado:</strong> {group.pinnedNotice}
          </span>
        </div>
      )}

      {/* Fluxo estilo Slack / X / Threads */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 flex flex-col gap-3">
        {messages.length === 0 ? (
          <div className="my-auto text-center py-10">
            <p className="text-sm font-semibold text-foreground">Nenhum fio ainda</p>
            <p className="text-xs text-muted mt-1">
              Mande a primeira mensagem em {group.name} para abrir o papo.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const threadOpen = openThreadId === m.id;
            const isCtBadge =
              m.postType === "ct_workout" ||
              m.postType === "ct_notice" ||
              m.postType === "ct_challenge";

            return (
              <article key={m.id} className="flex gap-2.5">
                {/* Coluna avatar + linha vertical do fio (Threads/X) */}
                <div className="flex flex-col items-center shrink-0">
                  <span className="w-8 h-8 rounded-full bg-foreground/[0.08] text-foreground text-[11px] font-bold flex items-center justify-center">
                    {getInitials(m.authorName)}
                  </span>
                  {(m.replies.length > 0 || threadOpen) && (
                    <span className="w-0.5 flex-1 bg-line rounded-full mt-1.5" aria-hidden="true" />
                  )}
                </div>

                {/* Conteúdo do fio */}
                <div className="flex-1 min-w-0 pb-2 border-b border-line/60">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="text-xs font-bold text-foreground">{m.authorName}</span>
                      {isCtBadge && (
                        <span className="px-1.5 py-0.5 rounded-full bg-lima/20 text-accent-text text-[9px] font-bold uppercase">
                          {CT_POST_KIND_LABELS[m.postType as CtPostKind]}
                        </span>
                      )}
                      <span className="text-[10px] text-muted">{formatShortTime(m.createdAt)}</span>
                    </div>

                    {m.authorId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenModeration({
                            id: m.id,
                            authorId: m.authorId,
                            authorName: m.authorName,
                          })
                        }
                        aria-label="Denunciar ou bloquear"
                        className="w-6 h-6 rounded-full flex items-center justify-center text-muted hover:text-foreground cursor-pointer shrink-0"
                      >
                        <Flag size={11} />
                      </button>
                    )}
                  </div>

                  {m.activityTitle && (
                    <div className="mt-1.5 rounded-xl border border-lima/40 bg-lima/10 px-2.5 py-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                      <Dumbbell size={12} className="text-accent-text" />
                      <span>{m.activityTitle}</span>
                    </div>
                  )}

                  {m.text && (
                    <p className="text-sm text-foreground mt-1 whitespace-pre-line break-words leading-snug">
                      {m.text}
                    </p>
                  )}

                  {m.mediaUrl && (
                    <div className="mt-2 rounded-2xl overflow-hidden border border-line max-w-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.mediaUrl} alt="Foto no fio" className="w-full max-h-56 object-cover" />
                    </div>
                  )}

                  {/* Reações e botão do fio */}
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    {(["bora", "voou", "tamo_junto"] as const).map((code) => {
                      const active = m.myReaction === code;
                      const count = m.reactions[code];
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => handleReaction(m.id, code)}
                          className={`h-7 px-2 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            active
                              ? "border-lima bg-lima text-grafite"
                              : "border-line bg-background text-muted hover:text-foreground hover:border-lima"
                          }`}
                        >
                          <span>{COURT_REACTION_LABELS[code]}</span>
                          {count > 0 && <span className="t-data text-[10px]">{count}</span>}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setOpenThreadId(threadOpen ? null : m.id);
                        setReplyDraft("");
                      }}
                      className={`h-7 px-2.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        threadOpen || m.replies.length > 0
                          ? "border-lima/45 bg-lima/10 text-foreground"
                          : "border-line bg-background text-muted hover:text-foreground"
                      }`}
                    >
                      <MessageSquare size={11} />
                      <span>
                        {m.replies.length > 0
                          ? `${m.replies.length} resposta${m.replies.length > 1 ? "s" : ""}`
                          : "Fio"}
                      </span>
                    </button>
                  </div>

                  {/* Respostas encadeadas estilo Slack / Threads */}
                  {threadOpen && (
                    <div className="mt-2.5 pl-3 border-l-2 border-lima/50 flex flex-col gap-2">
                      {m.replies.map((r) => (
                        <div key={r.id} className="rounded-xl bg-foreground/[0.03] px-3 py-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-foreground">{r.authorName}</span>
                            <span className="text-[10px] text-muted">{formatShortTime(r.createdAt)}</span>
                          </div>
                          <p className="text-foreground/90 mt-0.5 whitespace-pre-line break-words">
                            {r.text}
                          </p>
                        </div>
                      ))}

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSendReply(m.id);
                          }}
                          placeholder="Responder neste fio..."
                          className="h-9 px-3 rounded-full border border-line bg-background text-base sm:text-xs text-foreground flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendReply(m.id)}
                          disabled={isPending || !replyDraft.trim()}
                          className="h-9 px-3 rounded-full bg-lima text-grafite text-xs font-bold cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          Enviar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Compositor fixo na base */}
      <div className="p-3 border-t border-line bg-surface flex flex-col gap-2">
        {group.isCoach && (
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: "chat", label: "Mensagem" },
                { id: "ct_workout", label: "Treino CT" },
                { id: "ct_notice", label: "Aviso" },
                { id: "ct_challenge", label: "Desafio" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCoachMode(opt.id)}
                className={`h-7 px-2.5 rounded-full text-[10px] font-bold shrink-0 cursor-pointer ${
                  coachMode === opt.id
                    ? "bg-lima text-grafite"
                    : "bg-foreground/[0.05] text-muted hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {group.isCoach && coachMode !== "chat" && (
          <input
            type="text"
            value={coachTitle}
            onChange={(e) => setCoachTitle(e.target.value)}
            placeholder="Título do aviso ou desafio..."
            className="h-9 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
          />
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={composerText}
            onChange={(e) => setComposerText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSendMain();
            }}
            placeholder={
              group.isCoach && coachMode !== "chat"
                ? "Escreva os detalhes..."
                : `Escrever em ${group.name}...`
            }
            className="h-11 px-4 rounded-full border border-line bg-background text-base sm:text-sm text-foreground flex-1 min-w-0"
          />
          <button
            type="button"
            onClick={handleSendMain}
            disabled={isPending || !composerText.trim()}
            aria-label="Enviar"
            className="w-11 h-11 rounded-full bg-lima text-grafite flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
