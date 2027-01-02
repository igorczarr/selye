"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, Copy, Flag, Plus, Send, Users } from "lucide-react";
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
  type TurmaSnapshotDto,
} from "@/actions/areia-turma";
import {
  createFriendsGroup,
  type SocialTurmaSnapshot,
} from "@/actions/areia-social";
import type { FriendsNetworkSnapshot } from "@/actions/areia-friends";
import { TurmaFriendsSection } from "@/components/areia/turma-friends-section";
import {
  COURT_REACTION_LABELS,
  CT_POST_KIND_LABELS,
  type CourtReactionCode,
  type CtPostKind,
} from "@/core/areia/types";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import { TurmaFeedTab } from "@/components/areia/turma-feed-tab";
import { TurmaResenhaTab } from "@/components/areia/turma-resenha-tab";
import { TurmaRankingTab } from "@/components/areia/turma-ranking-tab";

export function AreiaTurmaView({
  data,
  social,
  network,
  activeDaysInYear,
  totalDaysInYear,
  initialInviteCode = "",
}: {
  data: TurmaSnapshotDto;
  social: SocialTurmaSnapshot;
  network: FriendsNetworkSnapshot;
  activeDaysInYear: number;
  totalDaysInYear: number;
  initialInviteCode?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"feed" | "resenha" | "ranking" | "grupos">(
    initialInviteCode ? "grupos" : "feed"
  );
  const [inviteInput, setInviteInput] = useState(initialInviteCode);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [newCtOpen, setNewCtOpen] = useState(false);
  const [newCtName, setNewCtName] = useState("");
  const [newCtLocation, setNewCtLocation] = useState("");

  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");

  const [postKind, setPostKind] = useState<CtPostKind>("ct_workout");
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");

  const [moderationPost, setModerationPost] = useState<{
    id: string;
    authorId: string;
    authorName: string;
  } | null>(null);

  const activeCt = data.cts[0] ?? null;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const copyInvite = async (code: string) => {
    const url = `${window.location.origin}/turma?convite=${code}`;
    await navigator.clipboard.writeText(url).catch((err) => {
      return err ? undefined : undefined;
    });
    setCopiedCode(code);
    notify("Link de convite copiado!");
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleJoin = () => {
    startTransition(async () => {
      const res = await joinByInviteCode(inviteInput);
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setInviteInput("");
      notify(`Você entrou em ${res.name}.`);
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

  const handleCreateGroup = () => {
    startTransition(async () => {
      const res = await createFriendsGroup({ name: newGroupName });
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setNewGroupOpen(false);
      setNewGroupName("");
      notify(`Grupo criado! Código: ${res.inviteCode}`);
      router.refresh();
    });
  };

  const handleCreateCt = () => {
    startTransition(async () => {
      const res = await createCtSpace({ name: newCtName, location: newCtLocation });
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setNewCtOpen(false);
      setNewCtName("");
      setNewCtLocation("");
      notify(`Mural do CT criado! Código: ${res.inviteCode}`);
      router.refresh();
    });
  };

  const handlePublishCt = () => {
    if (!activeCt) return;
    startTransition(async () => {
      const res = await publishCtMuralPost({
        ctId: activeCt.id,
        kind: postKind,
        title: postTitle,
        body: postBody,
      });
      if (!res.ok) {
        notify(res.error);
        return;
      }
      setPostTitle("");
      setPostBody("");
      notify("Publicado no Mural do CT!");
      router.refresh();
    });
  };

  const handlePartnerPing = (code: CourtReactionCode) => {
    startTransition(async () => {
      await sendPartnerReaction(code);
      notify(`Mandou "${COURT_REACTION_LABELS[code]}" pra dupla.`);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      <header className="flex items-end justify-between gap-3">
        <div>
          <span className="t-label">Rede atlética fechada</span>
          <h1 className="t-h1 mt-0.5">Turma</h1>
        </div>
        <button
          type="button"
          onClick={() => setTab("grupos")}
          className="h-9 px-3 rounded-full border border-line bg-surface text-xs font-semibold text-foreground cursor-pointer shrink-0"
        >
          + Convidar
        </button>
      </header>

      {/* 4 sub-abas: Feed (X/GymRats) · Resenha (WhatsApp/Telegram) · Ranking · Grupos */}
      <div className="grid grid-cols-4 p-1 rounded-full bg-surface border border-line gap-1">
        {(
          [
            { id: "feed", label: "Feed" },
            { id: "resenha", label: "Resenha" },
            { id: "ranking", label: "Ranking" },
            { id: "grupos", label: "Grupos" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-9 rounded-full text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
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

      {tab === "feed" && (
        <TurmaFeedTab
          currentUserId={social.currentUserId}
          currentUserName={social.currentUserName}
          groups={social.groups}
          posts={social.feedPosts}
          recentSessions={social.recentSessions}
          activeDaysInYear={activeDaysInYear}
          totalDaysInYear={totalDaysInYear}
          onOpenModeration={setModerationPost}
          onFeedback={notify}
        />
      )}

      {tab === "resenha" && (
        <TurmaResenhaTab
          currentUserId={social.currentUserId}
          groups={social.groups}
          chatByTeamId={social.chatByTeamId}
          onFeedback={notify}
        />
      )}

      {tab === "ranking" && (
        <TurmaRankingTab
          currentUserId={social.currentUserId}
          ranking={social.weeklyRanking}
        />
      )}

      {tab === "grupos" && (
        <div className="flex flex-col gap-4">
          <section className="card p-4 flex flex-col gap-2.5">
            <span className="text-xs font-semibold text-muted">
              Entrar com código (Dupla, Grupo ou CT)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                placeholder="DUPLA- / GRUPO- / CT-"
                className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground t-data flex-1 min-w-0"
              />
              <button type="button" onClick={handleJoin} disabled={isPending} className="btn btn-primary h-11 px-4 rounded-xl text-xs font-bold shrink-0">
                Entrar
              </button>
            </div>
          </section>

          {/* Dupla */}
          <section className="card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-10 h-10 rounded-full bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
                  <Users size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {data.dupla.partner ? data.dupla.partner.partnerFirstName : "Sua dupla"}
                  </p>
                  <p className="text-xs text-muted">
                    {data.dupla.partner ? data.dupla.partner.statusLabelPt : "Dor sempre privada"}
                  </p>
                </div>
              </div>
              {data.dupla.inviteCode ? (
                <button type="button" onClick={() => copyInvite(data.dupla.inviteCode!)} className="h-9 px-3 rounded-full border border-line text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
                  {copiedCode === data.dupla.inviteCode ? <Check size={13} /> : <Copy size={13} />}
                  <span className="t-data">{data.dupla.inviteCode}</span>
                </button>
              ) : (
                <button type="button" onClick={handleCreateDupla} disabled={isPending} className="btn btn-primary h-9 px-3.5 rounded-full text-xs font-bold shrink-0">
                  Criar dupla
                </button>
              )}
            </div>
            {data.dupla.partner && (
              <div className="flex items-center gap-2 flex-wrap">
                {(["bora", "voou", "tamo_junto"] as const).map((code) => (
                  <button key={code} type="button" onClick={() => handlePartnerPing(code)} className="h-8 px-3 rounded-full border border-line text-xs font-semibold hover:border-lima cursor-pointer">
                    {COURT_REACTION_LABELS[code]}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Criar Grupo de Amigos ou Mural do CT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setNewGroupOpen(true)} className="card p-4 text-left flex items-center gap-3 hover:border-lima cursor-pointer">
              <span className="w-9 h-9 rounded-full bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
                <Plus size={16} />
              </span>
              <div>
                <p className="text-sm font-bold text-foreground">Grupo de amigos</p>
                <p className="text-[11px] text-muted">Feed, ranking e resenha</p>
              </div>
            </button>
            <button type="button" onClick={() => setNewCtOpen(true)} className="card p-4 text-left flex items-center gap-3 hover:border-lima cursor-pointer">
              <span className="w-9 h-9 rounded-full bg-foreground/[0.06] text-foreground flex items-center justify-center shrink-0">
                <Plus size={16} />
              </span>
              <div>
                <p className="text-sm font-bold text-foreground">Mural do CT</p>
                <p className="text-[11px] text-muted">Professor publica avisos</p>
              </div>
            </button>
          </div>

          {/* Lista de grupos ativos */}
          <TurmaFriendsSection
            friends={network.friends}
            discover={network.discover}
            onFeedback={notify}
          />

          {social.groups.length > 0 && (
            <section className="card p-4 flex flex-col gap-2">
              <span className="text-xs font-bold text-foreground">Seus grupos</span>
              {social.groups.map((g) => (
                <div key={g.id} className="flex items-center justify-between gap-2 py-2 border-b border-line last:border-b-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{g.name}</p>
                    <p className="text-[11px] text-muted">{g.membersCount} membro(s) · {g.kind.toUpperCase()}</p>
                  </div>
                  {g.inviteCode && (
                    <button type="button" onClick={() => copyInvite(g.inviteCode!)} className="h-8 px-2.5 rounded-full border border-line text-[11px] font-semibold t-data inline-flex items-center gap-1 cursor-pointer shrink-0">
                      {copiedCode === g.inviteCode ? <Check size={12} /> : <Copy size={12} />}
                      {g.inviteCode}
                    </button>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* Compositor oficial do professor do CT */}
          {activeCt?.isCoach && (
            <section className="card p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">Publicar no {activeCt.name}</span>
                <div className="flex items-center gap-1">
                  {(["ct_workout", "ct_notice", "ct_challenge"] as const).map((k) => (
                    <button key={k} type="button" onClick={() => setPostKind(k)} className={`h-7 px-2.5 rounded-full text-[10px] font-bold cursor-pointer ${postKind === k ? "bg-lima text-grafite" : "bg-foreground/[0.04] text-muted"}`}>
                      {CT_POST_KIND_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>
              <input type="text" value={postTitle} onChange={(e) => setPostTitle(e.target.value)} placeholder="Título curto" className="h-10 px-3 rounded-xl border border-line bg-background text-base text-foreground" />
              <textarea value={postBody} onChange={(e) => setPostBody(e.target.value)} rows={2} placeholder="Detalhes..." className="p-3 rounded-xl border border-line bg-background text-base text-foreground resize-none" />
              <button type="button" onClick={handlePublishCt} disabled={isPending} className="btn btn-primary h-10 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5">
                <Send size={13} />
                <span>Publicar no Mural</span>
              </button>
            </section>
          )}
        </div>
      )}

      <MobileBottomSheet open={newGroupOpen} onClose={() => setNewGroupOpen(false)} title="Criar grupo de amigos" accent="lima">
        <div className="p-4 flex flex-col gap-3">
          <input type="text" value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="Ex.: Pelada da Terça" className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground" />
          <button type="button" onClick={handleCreateGroup} disabled={isPending} className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full">
            {isPending ? "Criando..." : "Criar grupo"}
          </button>
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet open={newCtOpen} onClose={() => setNewCtOpen(false)} title="Criar Mural do CT" accent="lima">
        <div className="p-4 flex flex-col gap-3">
          <input type="text" value={newCtName} onChange={(e) => setNewCtName(e.target.value)} placeholder="Nome do CT ou arena" className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground" />
          <input type="text" value={newCtLocation} onChange={(e) => setNewCtLocation(e.target.value)} placeholder="Cidade / bairro (opcional)" className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground" />
          <button type="button" onClick={handleCreateCt} disabled={isPending} className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full">
            {isPending ? "Criando..." : "Criar Mural do CT"}
          </button>
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet open={Boolean(moderationPost)} onClose={() => setModerationPost(null)} title="Segurança da turma">
        <div className="p-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!moderationPost) return;
              startTransition(async () => {
                await reportTurmaItem({ targetType: "post", targetId: moderationPost.id, reason: "Denúncia feita na Turma" });
                setModerationPost(null);
                notify("Denúncia enviada para análise.");
              });
            }}
            className="min-h-[48px] px-4 rounded-xl border border-line bg-surface text-sm font-semibold text-foreground flex items-center gap-2.5 cursor-pointer"
          >
            <Flag size={16} className="text-amber-500" />
            <span>Denunciar publicação</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!moderationPost) return;
              startTransition(async () => {
                await blockTurmaMember(moderationPost.authorId);
                setModerationPost(null);
                notify(`${moderationPost.authorName} foi bloqueado.`);
                router.refresh();
              });
            }}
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
