"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import {
  clearReadNotifications,
  getCleanNotificationsFeed,
  markAllCleanNotificationsRead,
  markCleanNotificationRead,
  sendPartnerNudgeAction,
  type CleanNotificationItem,
} from "@/actions/areia-notifications";
import {
  PARTNER_NUDGE_PRESETS,
  type PartnerNudgeCode,
} from "@/core/areia/sand-notifications";

const REPLY_CODES: PartnerNudgeCode[] = ["to_indo", "ja_fui", "tamo_junto"];

function formatRelativeTimePt(isoStr: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000));
  if (diffSec < 60) return "Agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  return `${Math.floor(diffHours / 24)}d`;
}

function notifyBadgeRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("selye:notifications-updated"));
  }
}

export function AccountNotificationsPanel() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState<CleanNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCleanNotificationsFeed()
      .then((feed) => {
        if (active) setItems(feed.items);
      })
      .catch((err: unknown) => {
        if (active) setFeedback(err instanceof Error ? "Não foi possível carregar os avisos." : "Erro ao carregar avisos.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = items.filter((n) => !n.isRead).length;
  const hasRead = items.some((n) => n.isRead);

  const handleMarkRead = (item: CleanNotificationItem) => {
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    startTransition(async () => {
      await markCleanNotificationRead(item.id);
      notifyBadgeRefresh();
      if (item.actionUrl) router.push(item.actionUrl);
    });
  };

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    startTransition(async () => {
      await markAllCleanNotificationsRead();
      notifyBadgeRefresh();
    });
  };

  const handleClearRead = () => {
    setItems((prev) => prev.filter((n) => !n.isRead));
    startTransition(async () => {
      await clearReadNotifications();
      notifyBadgeRefresh();
    });
  };

  const handleQuickReply = (item: CleanNotificationItem, code: PartnerNudgeCode) => {
    if (!item.senderUserId) return;
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    startTransition(async () => {
      await sendPartnerNudgeAction({
        targetUserId: item.senderUserId!,
        code,
        replyToNotificationId: item.id,
      });
      notifyBadgeRefresh();
      setFeedback(`Respondido: "${PARTNER_NUDGE_PRESETS[code].shortLabelPt}"`);
      setTimeout(() => setFeedback(null), 2200);
    });
  };

  return (
    <div className="flex flex-col gap-4 py-2 text-foreground">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Notificações</h2>
          <p className="text-xs text-muted mt-0.5">
            Avisos leves no app e por push. Sem envio por e-mail.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full border border-line bg-surface text-[11px] font-semibold t-data text-muted shrink-0">
          {unreadCount} nova(s)
        </span>
      </div>

      {(unreadCount > 0 || hasRead) && (
        <div className="flex items-center gap-2 flex-wrap">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isPending}
              className="h-8 px-3 rounded-full border border-line bg-surface text-xs font-semibold text-foreground hover:border-lima inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck size={13} />
              <span>Marcar lidas</span>
            </button>
          )}
          {hasRead && (
            <button
              type="button"
              onClick={handleClearRead}
              disabled={isPending}
              className="h-8 px-3 rounded-full border border-line bg-surface text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Limpar lidas</span>
            </button>
          )}
        </div>
      )}

      {feedback && (
        <p className="rounded-xl border border-lima/45 bg-lima/10 px-3 py-2 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {loading ? (
        <div className="flex flex-col gap-2">
          <div className="h-16 rounded-2xl skeleton" />
          <div className="h-16 rounded-2xl skeleton" />
        </div>
      ) : items.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line">
          <span className="w-10 h-10 rounded-full bg-foreground/[0.05] text-muted flex items-center justify-center">
            <Bell size={18} />
          </span>
          <p className="text-sm font-semibold text-foreground">Tudo tranquilo por aqui</p>
          <p className="text-xs text-muted max-w-[260px]">
            Quando sua dupla, amigos ou CT mandarem um toque, aparece aqui e no push.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 max-h-[56vh] overflow-y-auto pr-0.5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-3.5 flex flex-col gap-2 transition-colors ${
                item.isRead
                  ? "border-line bg-foreground/[0.015] opacity-75"
                  : "border-lima/55 bg-lima/[0.08]"
              }`}
            >
              <button
                type="button"
                onClick={() => handleMarkRead(item)}
                className="text-left flex flex-col gap-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5 min-w-0">
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-lima shrink-0" />}
                    <span className="truncate">{item.title}</span>
                  </span>
                  <span className="text-[10px] t-data text-muted shrink-0">
                    {formatRelativeTimePt(item.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-muted leading-snug">{item.body}</p>
              </button>

              {item.senderUserId && (
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {REPLY_CODES.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleQuickReply(item, code)}
                      className="h-7 px-2.5 rounded-full border border-line bg-surface hover:border-lima text-[11px] font-semibold text-foreground cursor-pointer"
                    >
                      {PARTNER_NUDGE_PRESETS[code].shortLabelPt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
