"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  Copy,
  Flag,
  MessageSquare,
  Plus,
  Send,
  Users,
} from "lucide-react";
import {
  createOrGetDuplaInvite,
  joinByInviteCode,
  sendPartnerReaction,
} from "@/actions/areia-dupla";
import {
  blockTurmaMember,
  createCtSpace,
  publishCtMuralPost,
  reportTurmaItem,
  toggleCourtReaction,
  type TurmaSnapshotDto,
} from "@/actions/areia-turma";
import {
  COURT_REACTION_LABELS,
  CT_POST_KIND_LABELS,
  type CourtReactionCode,
  type CtPostKind,
} from "@/core/areia/types";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

export function AreiaTurmaView({
  data,
  initialInviteCode = "",
}: {
  data: TurmaSnapshotDto;
  initialInviteCode?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"dupla" | "ct">(
    initialInviteCode.toUpperCase().startsWith("CT-") ? "ct" : "dupla"
  );
  const [inviteInput, setInviteInput] = useState(initialInviteCode);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [newCtOpen, setNewCtOpen] = useState(false);
  const [newCtName, setNewCtName] = useState("");
  const [newCtLocation, setNewCtLocation] = useState("");

  const [postFilter, setPostFilter] = useState<"all" | CtPostKind>("all");
  const [postKind, setPostKind] = useState<CtPostKind>("ct_workout");
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");

  const [moderationPost, setModerationPost] = useState<{
    id: string;
    authorId: string;
    authorName: string;
  } | null>(null);

  const activeCt = data.cts[0] ?? null;

  const copyInvite = async (code: string) => {
    const url = `${window.location.origin}/turma?convite=${code}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleJoin = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await joinByInviteCode(inviteInput);
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setInviteInput("");
      setFeedback(`Você entrou em ${res.name}.`);
      setTab(res.kind === "ct" ? "ct" : "dupla");
      router.refresh();
    });
  };

  const handleCreateDupla = () => {
    startTransition(async () => {
      const res = await createOrGetDuplaInvite();
      await copyInvite(res.inviteCode);
      router.refresh();
    });
  };

  const handleCreateCt = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await createCtSpace({ name: newCtName, location: newCtLocation });
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setNewCtOpen(false);
      setNewCtName("");
      setNewCtLocation("");
      setTab("ct");
      router.refresh();
    });
  };

  const handlePublish = () => {
    if (!activeCt) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await publishCtMuralPost({
        ctId: activeCt.id,
        kind: postKind,
        title: postTitle,
        body: postBody,
      });
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setPostTitle("");
      setPostBody("");
      router.refresh();
    });
  };

  const handleReaction = (postId: string, code: CourtReactionCode) => {
    startTransition(async () => {
      await toggleCourtReaction(postId, code);
      router.refresh();
    });
  };

  const handlePartnerPing = (code: CourtReactionCode) => {
    startTransition(async () => {
      await sendPartnerReaction(code);
      setFeedback(`Mandou "${COURT_REACTION_LABELS[code]}" pra dupla.`);
      router.refresh();
    });
  };

  const handleReport = () => {
    if (!moderationPost) return;
    startTransition(async () => {
      await reportTurmaItem({
        targetType: "post",
        targetId: moderationPost.id,
        reason: "Denúncia feita na Turma",
      });
      setModerationPost(null);
      setFeedback("Denúncia enviada para análise.");
    });
  };

  const handleBlock = () => {
    if (!moderationPost) return;
    startTransition(async () => {
      await blockTurmaMember(moderationPost.authorId);
      setModerationPost(null);
      setFeedback(`${moderationPost.authorName} foi bloqueado.`);
      router.refresh();
    });
  };

  const visiblePosts = activeCt
    ? activeCt.posts.filter((p) => postFilter === "all" || p.kind === postFilter)
    : [];

  return (
    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
      <header className="flex items-start justify-between gap-3">
        <div>
          <span className="t-label">Fechado por convite</span>
          <h1 className="t-h1 mt-1">Sua turma</h1>
        </div>
      </header>

      {/* Seletor Dupla | Mural do CT */}
      <div className="grid grid-cols-2 p-1 rounded-full bg-surface border border-line gap-1">
        {(
          [
            { id: "dupla", label: "Dupla" },
            { id: "ct", label: "Mural do CT" },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-10 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? "bg-lima text-grafite"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <p className="rounded-2xl border border-lima/40 bg-lima/10 px-4 py-2.5 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {/* Entrar por código (sempre acessível para convites) */}
      {(initialInviteCode || (!data.dupla.partner && tab === "dupla") || (!activeCt && tab === "ct")) && (
        <section className="card p-4 flex flex-col gap-3">
          <span className="text-xs font-semibold text-muted">
            Entrar com código de convite (Dupla ou CT)
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
              placeholder="DUPLA-XXXX ou CT-XXXX"
              className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground t-data flex-1 min-w-0"
            />
            <button
              type="button"
              onClick={handleJoin}
              disabled={isPending}
              className="btn btn-primary h-11 px-4 rounded-xl text-xs font-bold shrink-0"
            >
              Entrar
            </button>
          </div>
        </section>
      )}

      {tab === "dupla" && (
        <section className="card p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-full bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
                <Users size={20} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate">
                  {data.dupla.partner
                    ? `${data.dupla.partner.partnerFirstName}`
                    : "Aguardando sua dupla"}
                </p>
                <p className="text-xs text-muted">
                  {data.dupla.partner
                    ? data.dupla.partner.statusLabelPt
                    : "Cada um com seu plano · dor sempre privada"}
                </p>
              </div>
            </div>

            {data.dupla.partner?.daysUntilChampionship !== null &&
              data.dupla.partner?.daysUntilChampionship !== undefined && (
                <span className="t-data text-xs px-2.5 py-1 rounded-full bg-noite text-lima shrink-0">
                  {data.dupla.partner.daysUntilChampionship > 0
                    ? `${data.dupla.partner.daysUntilChampionship}d`
                    : "Hoje"}
                </span>
              )}
          </div>

          {data.dupla.recentReactionPt && (
            <p className="text-xs text-foreground rounded-xl bg-foreground/[0.04] px-3 py-2">
              Último recado da dupla: <strong>{data.dupla.recentReactionPt}</strong>
            </p>
          )}

          {data.dupla.partner ? (
            <div className="flex items-center gap-2 flex-wrap">
              {(["bora", "voou", "tamo_junto"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handlePartnerPing(code)}
                  disabled={isPending}
                  className="h-10 px-4 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground cursor-pointer"
                >
                  {COURT_REACTION_LABELS[code]}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              {data.dupla.inviteCode ? (
                <>
                  <span className="t-data text-sm font-bold text-foreground">
                    {data.dupla.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyInvite(data.dupla.inviteCode!)}
                    className="btn btn-primary h-10 px-4 rounded-full text-xs font-semibold"
                  >
                    {copiedCode === data.dupla.inviteCode ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedCode === data.dupla.inviteCode ? "Copiado" : "Copiar link"}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateDupla}
                  disabled={isPending}
                  className="btn btn-primary h-11 rounded-full text-xs font-bold w-full"
                >
                  Gerar convite da dupla
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {tab === "ct" && (
        <div className="flex flex-col gap-4">
          {!activeCt ? (
            <section className="card p-5 flex flex-col gap-3">
              <h2 className="t-h3">Mural do CT</h2>
              <p className="text-sm text-muted">
                O professor publica treino, aviso e desafio. Cada aluno mantém o próprio plano e dores em sigilo.
              </p>
              <button
                type="button"
                onClick={() => setNewCtOpen(true)}
                className="btn btn-primary h-11 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                <Plus size={15} />
                <span>Sou professor: criar Mural do CT</span>
              </button>
            </section>
          ) : (
            <>
              <section className="card p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-foreground truncate">
                    {activeCt.name}
                  </h2>
                  <p className="text-xs text-muted">
                    {activeCt.membersCount}{" "}
                    {activeCt.membersCount === 1 ? "pessoa" : "pessoas"}
                    {activeCt.location ? ` · ${activeCt.location}` : ""}
                  </p>
                </div>
                {activeCt.inviteCode && (
                  <button
                    type="button"
                    onClick={() => copyInvite(activeCt.inviteCode!)}
                    className="h-9 px-3 rounded-full border border-line text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedCode === activeCt.inviteCode ? <Check size={13} /> : <Copy size={13} />}
                    <span className="t-data">{activeCt.inviteCode}</span>
                  </button>
                )}
              </section>

              {activeCt.isCoach && (
                <section className="card p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">
                      Publicar no Mural
                    </span>
                    <div className="flex items-center gap-1">
                      {(["ct_workout", "ct_notice", "ct_challenge"] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setPostKind(k)}
                          className={`h-8 px-2.5 rounded-full text-[11px] font-bold cursor-pointer ${
                            postKind === k
                              ? "bg-lima text-grafite"
                              : "bg-foreground/[0.04] text-muted"
                          }`}
                        >
                          {CT_POST_KIND_LABELS[k]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Título curto (ex.: Treino de sábado às 8h)"
                    className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground"
                  />
                  <textarea
                    value={postBody}
                    onChange={(e) => setPostBody(e.target.value)}
                    rows={2}
                    placeholder="Detalhes do treino, aviso ou desafio..."
                    className="p-3 rounded-xl border border-line bg-background text-base text-foreground resize-none"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-muted">
                      Planos individuais e dores permanecem privados.
                    </span>
                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={isPending}
                      className="btn btn-primary h-10 px-4 rounded-full text-xs font-bold shrink-0"
                    >
                      <Send size={13} />
                      <span>Publicar</span>
                    </button>
                  </div>
                </section>
              )}

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: "all", label: "Tudo" },
                    { id: "ct_workout", label: "Treinos" },
                    { id: "ct_notice", label: "Avisos" },
                    { id: "ct_challenge", label: "Desafios" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPostFilter(f.id)}
                    className={`h-8 px-3 rounded-full border text-xs font-semibold shrink-0 cursor-pointer ${
                      postFilter === f.id
                        ? "border-lima bg-lima/15 text-foreground"
                        : "border-line bg-surface text-muted"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {visiblePosts.length === 0 ? (
                <p className="card p-5 text-sm text-muted text-center">
                  Ainda sem publicações neste filtro.
                </p>
              ) : (
                visiblePosts.map((post) => (
                  <article key={post.id} className="card p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-lima/20 text-accent-text text-[10px] font-bold uppercase">
                            {CT_POST_KIND_LABELS[post.kind]}
                          </span>
                          <span className="text-xs text-muted truncate">
                            {post.authorName}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-foreground mt-1.5">
                          {post.title}
                        </h3>
                        {post.body && (
                          <p className="text-xs text-muted mt-1 whitespace-pre-line">
                            {post.body}
                          </p>
                        )}
                      </div>

                      {post.authorId !== data.currentUserId && (
                        <button
                          type="button"
                          onClick={() =>
                            setModerationPost({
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

                    <div className="flex items-center gap-2 flex-wrap">
                      {(["bora", "voou", "tamo_junto"] as const).map((code) => {
                        const active = post.myReaction === code;
                        const count = post.reactions[code];
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => handleReaction(post.id, code)}
                            className={`h-8 px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              active
                                ? "border-lima bg-lima text-grafite"
                                : "border-line bg-surface text-foreground hover:border-lima"
                            }`}
                          >
                            <span>{COURT_REACTION_LABELS[code]}</span>
                            {count > 0 && (
                              <span className="t-data text-[11px]">{count}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                ))
              )}

              <section className="rounded-2xl border border-dashed border-line px-4 py-3 flex items-center gap-3">
                <MessageSquare size={16} className="text-muted shrink-0" />
                <p className="text-xs text-muted">
                  <strong>Resenha da turma:</strong> chat fechado em tempo real entra na etapa 3, depois que as turmas estiverem ativas no Mural.
                </p>
              </section>
            </>
          )}
        </div>
      )}

      {/* Modal: Criar CT */}
      <MobileBottomSheet
        open={newCtOpen}
        onClose={() => setNewCtOpen(false)}
        title="Criar Mural do CT"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-3">
          <input
            type="text"
            value={newCtName}
            onChange={(e) => setNewCtName(e.target.value)}
            placeholder="Nome do CT ou arena"
            className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground"
          />
          <input
            type="text"
            value={newCtLocation}
            onChange={(e) => setNewCtLocation(e.target.value)}
            placeholder="Cidade / bairro (opcional)"
            className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground"
          />
          <button
            type="button"
            onClick={handleCreateCt}
            disabled={isPending}
            className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
          >
            {isPending ? "Criando..." : "Criar Mural do CT"}
          </button>
        </div>
      </MobileBottomSheet>

      {/* Modal: Denúncia / Bloqueio */}
      <MobileBottomSheet
        open={Boolean(moderationPost)}
        onClose={() => setModerationPost(null)}
        title="Segurança da turma"
      >
        <div className="p-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleReport}
            disabled={isPending}
            className="min-h-[48px] px-4 rounded-xl border border-line bg-surface text-sm font-semibold text-foreground flex items-center gap-2.5 cursor-pointer"
          >
            <Flag size={16} className="text-amber-500" />
            <span>Denunciar publicação</span>
          </button>
          <button
            type="button"
            onClick={handleBlock}
            disabled={isPending}
            className="min-h-[48px] px-4 rounded-xl border border-red-400/40 bg-red-500/8 text-sm font-semibold text-red-600 dark:text-red-400 flex items-center gap-2.5 cursor-pointer"
          >
            <Ban size={16} />
            <span>Bloquear {moderationPost?.authorName}</span>
          </button>
        </div>
      </MobileBottomSheet>
    </div>
  );
}
