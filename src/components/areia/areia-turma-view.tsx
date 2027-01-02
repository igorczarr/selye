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
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { createOrGetDuplaInvite, joinByInviteCode } from "@/actions/areia-dupla";
import { blockTurmaMember, createCtSpace, reportTurmaItem, type TurmaSnapshotDto } from "@/actions/areia-turma";
import { createFriendsGroup, type SocialTurmaSnapshot } from "@/actions/areia-social";
import type { FriendsNetworkSnapshot } from "@/actions/areia-friends";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import { TurmaRankingTab } from "@/components/areia/turma-ranking-tab";
import { TurmaThreadRoom } from "@/components/areia/turma-thread-room";

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("") || "CT"
  );
}

function formatInboxTime(isoStr?: string): string {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function AreiaTurmaView({
  data,
  social,
  network: _network,
  activeDaysInYear: _activeDaysInYear,
  totalDaysInYear: _totalDaysInYear,
  initialInviteCode = "",
}: {
  data: TurmaSnapshotDto;
  social: SocialTurmaSnapshot;
  network: FriendsNetworkSnapshot;
  activeDaysInYear: number;
  totalDaysInYear: number;
  initialInviteCode?: string;
}) {
  void _network;
  void _activeDaysInYear;
  void _totalDaysInYear;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterKind, setFilterKind] = useState<"all" | "dupla" | "ct" | "grupo">("all");
  const [rankingOpen, setRankingOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(Boolean(initialInviteCode));
  const [inviteInput, setInviteInput] = useState(initialInviteCode);
  const [newCtName, setNewCtName] = useState("");
  const [newCtLocation, setNewCtLocation] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [moderationPost, setModerationPost] = useState<{
    id: string;
    authorId: string;
    authorName: string;
  } | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const copyInvite = async (code: string) => {
    const url = `${window.location.origin}/turma?convite=${code}`;
    await navigator.clipboard.writeText(url).catch((err: unknown) => {
      return err instanceof Error ? err.message : "clipboard_unavailable";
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
      setActionsOpen(false);
      notify(`Você entrou em ${res.name}.`);
      router.refresh();
    });
  };

  const handleCreateDupla = () => {
    startTransition(async () => {
      const res = await createOrGetDuplaInvite();
      await copyInvite(res.inviteCode);
      setActionsOpen(false);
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
      setNewGroupName("");
      setActionsOpen(false);
      setSelectedTeamId(res.teamId);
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
      setNewCtName("");
      setNewCtLocation("");
      setActionsOpen(false);
      notify(`Mural do CT criado! Código: ${res.inviteCode}`);
      router.refresh();
    });
  };

  const filteredGroups = social.groups
    .filter((g) => filterKind === "all" || g.kind === filterKind)
    .filter((g) => {
      const q = searchQuery.trim().toLowerCase();
      return !q || g.name.toLowerCase().includes(q);
    });

  const activeGroup = selectedTeamId
    ? social.groups.find((g) => g.id === selectedTeamId) ?? null
    : null;

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto">
      {feedback && (
        <p className="rounded-2xl border border-lima/45 bg-lima/10 px-4 py-2.5 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {/* Split View: Caixa de entrada estilo WhatsApp + Conversa estilo Slack/X/Threads */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 items-start">
        {/* Lista de conversas (estilo WhatsApp) */}
        <section
          className={`flex flex-col gap-3 ${activeGroup ? "hidden lg:flex" : "flex"}`}
        >
          <header className="flex items-center justify-between gap-2">
            <div>
              <h1 className="t-h1">Turma</h1>
              <p className="text-xs text-muted mt-0.5">
                Conversas em fios, dupla e CT
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setRankingOpen(true)}
                aria-label="Ver ranking semanal"
                className="h-9 px-3 rounded-full border border-line bg-surface text-xs font-semibold text-foreground inline-flex items-center gap-1 cursor-pointer hover:border-lima"
              >
                <Trophy size={13} className="text-accent-text" />
                <span>Ranking</span>
              </button>
              <button
                type="button"
                onClick={() => setActionsOpen(true)}
                aria-label="Nova conversa ou convite"
                className="w-9 h-9 rounded-full bg-lima text-grafite flex items-center justify-center cursor-pointer"
              >
                <Plus size={18} strokeWidth={2.4} />
              </button>
            </div>
          </header>

          {/* Busca estilo WhatsApp */}
          <label className="relative flex items-center">
            <Search size={15} className="absolute left-3.5 text-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar conversa, CT ou dupla..."
              className="w-full h-10 pl-9 pr-3.5 rounded-full border border-line bg-surface text-base sm:text-xs text-foreground"
            />
          </label>

          {/* Filtros */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: "all", label: "Todas" },
                { id: "dupla", label: "Dupla" },
                { id: "ct", label: "CT" },
                { id: "grupo", label: "Grupos" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterKind(f.id)}
                className={`h-8 px-3 rounded-full border text-xs font-semibold shrink-0 cursor-pointer ${
                  filterKind === f.id
                    ? "border-lima bg-lima text-grafite"
                    : "border-line bg-surface text-muted"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Lista vertical estilo WhatsApp */}
          <div className="rounded-3xl border border-line bg-surface overflow-hidden divide-y divide-line">
            {filteredGroups.length === 0 ? (
              <div className="p-6 text-center flex flex-col items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-lima/15 text-accent-text flex items-center justify-center">
                  <MessageSquare size={20} />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">Nenhuma conversa ainda</p>
                  <p className="text-xs text-muted mt-0.5">
                    Crie uma dupla, grupo de amigos ou mural do CT.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActionsOpen(true)}
                  className="btn btn-primary h-9 px-4 rounded-full text-xs font-bold"
                >
                  + Nova conversa
                </button>
              </div>
            ) : (
              filteredGroups.map((g) => {
                const msgs = social.chatByTeamId[g.id] ?? [];
                const last = msgs[msgs.length - 1];
                const isSelected = activeGroup?.id === g.id;
                const preview = last
                  ? `${last.authorName.split(/\s+/)[0]}: ${last.text || last.activityTitle || "Foto"}`
                  : g.pinnedNotice ?? "Sem mensagens ainda · toque para abrir";

                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedTeamId(g.id)}
                    className={`w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? "bg-lima/12" : "hover:bg-foreground/[0.03]"
                    }`}
                  >
                    <span
                      className={`w-11 h-11 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        g.kind === "dupla"
                          ? "bg-lima text-grafite"
                          : g.kind === "ct"
                            ? "bg-noite text-lima"
                            : "bg-foreground/[0.08] text-foreground"
                      }`}
                    >
                      {getInitials(g.name)}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-foreground truncate">{g.name}</span>
                        <span className="text-[10px] text-muted shrink-0">
                          {formatInboxTime(last?.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-muted truncate">{preview}</p>
                        {msgs.length > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-lima/25 text-accent-text text-[10px] font-bold t-data flex items-center justify-center shrink-0">
                            {msgs.length}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Painel do fio aberto (Slack / X / Threads) */}
        <div className={`${activeGroup ? "block" : "hidden lg:block"}`}>
          {activeGroup ? (
            <TurmaThreadRoom
              currentUserId={social.currentUserId}
              group={activeGroup}
              messages={social.chatByTeamId[activeGroup.id] ?? []}
              onBack={() => setSelectedTeamId(null)}
              onCopyInvite={copyInvite}
              copiedCode={copiedCode}
              onOpenModeration={setModerationPost}
              onFeedback={notify}
            />
          ) : (
            <div className="rounded-3xl border border-dashed border-line bg-surface/60 min-h-[420px] flex flex-col items-center justify-center p-8 text-center gap-2">
              <span className="w-12 h-12 rounded-full bg-lima/15 text-accent-text flex items-center justify-center">
                <Users size={22} />
              </span>
              <p className="text-sm font-bold text-foreground">Selecione uma conversa</p>
              <p className="text-xs text-muted max-w-[280px]">
                Cada conversa abre em fios estilo Threads e Slack para responder sem bagunçar o papo.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Sheet: Nova conversa / entrar com código */}
      <MobileBottomSheet
        open={actionsOpen}
        onClose={() => setActionsOpen(false)}
        title="Nova conversa ou convite"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-foreground">Entrar com código</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                placeholder="DUPLA- / GRUPO- / CT-"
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
          </div>

          <div className="border-t border-line pt-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-foreground">Sua dupla</p>
              <p className="text-[11px] text-muted">
                {data.dupla.inviteCode ? `Código: ${data.dupla.inviteCode}` : "Convide seu parceiro de quadra"}
              </p>
            </div>
            {data.dupla.inviteCode ? (
              <button
                type="button"
                onClick={() => copyInvite(data.dupla.inviteCode!)}
                className="h-9 px-3 rounded-full border border-line text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedCode === data.dupla.inviteCode ? <Check size={13} /> : <Copy size={13} />}
                <span>Copiar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateDupla}
                disabled={isPending}
                className="btn btn-primary h-9 px-3.5 rounded-full text-xs font-bold"
              >
                Criar dupla
              </button>
            )}
          </div>

          <div className="border-t border-line pt-3 flex flex-col gap-2">
            <span className="text-xs font-bold text-foreground">Criar grupo de amigos</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Ex.: Pelada da Terça"
                className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground flex-1 min-w-0"
              />
              <button
                type="button"
                onClick={handleCreateGroup}
                disabled={isPending}
                className="h-10 px-3.5 rounded-xl bg-foreground text-background text-xs font-bold cursor-pointer shrink-0"
              >
                Criar
              </button>
            </div>
          </div>

          <div className="border-t border-line pt-3 flex flex-col gap-2">
            <span className="text-xs font-bold text-foreground">Criar Mural do CT</span>
            <input
              type="text"
              value={newCtName}
              onChange={(e) => setNewCtName(e.target.value)}
              placeholder="Nome do CT ou arena"
              className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newCtLocation}
                onChange={(e) => setNewCtLocation(e.target.value)}
                placeholder="Cidade / bairro (opcional)"
                className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-xs text-foreground flex-1 min-w-0"
              />
              <button
                type="button"
                onClick={handleCreateCt}
                disabled={isPending}
                className="h-10 px-3.5 rounded-xl bg-foreground text-background text-xs font-bold cursor-pointer shrink-0"
              >
                Criar
              </button>
            </div>
          </div>
        </div>
      </MobileBottomSheet>

      {/* Sheet: Ranking semanal */}
      <MobileBottomSheet
        open={rankingOpen}
        onClose={() => setRankingOpen(false)}
        title="Ranking semanal"
        accent="lima"
      >
        <div className="p-4">
          <TurmaRankingTab
            currentUserId={social.currentUserId}
            ranking={social.weeklyRanking}
          />
        </div>
      </MobileBottomSheet>

      {/* Sheet: Denunciar / Bloquear */}
      <MobileBottomSheet
        open={Boolean(moderationPost)}
        onClose={() => setModerationPost(null)}
        title="Segurança da turma"
      >
        <div className="p-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!moderationPost) return;
              startTransition(async () => {
                await reportTurmaItem({
                  targetType: "post",
                  targetId: moderationPost.id,
                  reason: "Denúncia feita na Turma",
                });
                setModerationPost(null);
                notify("Denúncia enviada para análise.");
              });
            }}
            className="min-h-[48px] px-4 rounded-xl border border-line bg-surface text-sm font-semibold text-foreground flex items-center gap-2.5 cursor-pointer"
          >
            <Flag size={16} className="text-amber-500" />
            <span>Denunciar mensagem</span>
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
