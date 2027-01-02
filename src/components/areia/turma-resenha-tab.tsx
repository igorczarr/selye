"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pin, RefreshCw, Send } from "lucide-react";
import {
  sendGroupChatMessage,
  type GroupChatMessageDto,
  type SocialGroupDto,
} from "@/actions/areia-social";

export function TurmaResenhaTab({
  currentUserId,
  groups,
  chatByTeamId,
  onFeedback,
}: {
  currentUserId: string;
  groups: SocialGroupDto[];
  chatByTeamId: Record<string, GroupChatMessageDto[]>;
  onFeedback: (msg: string) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedTeamId, setSelectedTeamId] = useState<string>(groups[0]?.id ?? "");
  const [text, setText] = useState("");

  if (groups.length === 0) {
    return (
      <section className="card p-6 text-center text-sm text-muted">
        Entre ou crie uma Dupla, Grupo de Amigos ou CT na aba <strong>Grupos</strong> para abrir a Resenha.
      </section>
    );
  }

  const activeGroup = groups.find((g) => g.id === selectedTeamId) ?? groups[0];
  const messages = chatByTeamId[activeGroup.id] ?? [];

  const handleSend = () => {
    const clean = text.trim();
    if (!clean) return;
    startTransition(async () => {
      const res = await sendGroupChatMessage({ teamId: activeGroup.id, text: clean });
      if (!res.ok) {
        onFeedback(res.error);
        return;
      }
      setText("");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Seletor de sala */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedTeamId(g.id)}
              className={`h-8 px-3 rounded-full border text-xs font-semibold shrink-0 cursor-pointer ${
                activeGroup.id === g.id
                  ? "border-lima bg-lima text-grafite"
                  : "border-line bg-surface text-muted"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => router.refresh()}
          aria-label="Atualizar mensagens"
          className="w-8 h-8 rounded-full border border-line flex items-center justify-center text-muted hover:text-foreground shrink-0 cursor-pointer"
        >
          <RefreshCw size={13} />
        </button>
      </div>

      {/* Aviso fixado do professor (estilo Telegram) */}
      {activeGroup.pinnedNotice && (
        <div className="rounded-2xl border border-lima/45 bg-lima/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-foreground">
          <Pin size={13} className="text-accent-text shrink-0" />
          <span className="truncate">
            <strong>Aviso:</strong> {activeGroup.pinnedNotice}
          </span>
        </div>
      )}

      {/* Mensagens em bolhas (estilo WhatsApp / Telegram) */}
      <section className="card p-3.5 flex flex-col gap-2.5 min-h-[280px] max-h-[420px] overflow-y-auto">
        {messages.length === 0 ? (
          <p className="text-xs text-muted text-center my-auto py-8">
            Nenhuma mensagem ainda em {activeGroup.name}. Puxe a resenha!
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.authorId === currentUserId;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm ${
                    mine
                      ? "bg-noite text-osso rounded-br-sm"
                      : "bg-foreground/[0.06] text-foreground rounded-bl-sm"
                  }`}
                >
                  {!mine && (
                    <span className="text-[10px] font-bold text-accent-text block mb-0.5">
                      {m.authorName}
                    </span>
                  )}
                  <p className="whitespace-pre-line break-words">{m.text}</p>
                  <span className={`text-[10px] block mt-0.5 text-right ${mine ? "text-nevoa" : "text-muted"}`}>
                    {new Date(m.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Envio */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          placeholder={`Mensagem em ${activeGroup.name}...`}
          className="h-11 px-4 rounded-full border border-line bg-surface text-base text-foreground flex-1 min-w-0"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={isPending || !text.trim()}
          aria-label="Enviar mensagem"
          className="w-11 h-11 rounded-full bg-lima text-grafite flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Send size={17} />
        </button>
      </div>
    </div>
  );
}
