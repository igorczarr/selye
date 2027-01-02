"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Trash2, X } from "lucide-react";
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
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import { useViewport } from "@/hooks/use-viewport";
import type { RescheduleProposal } from "@/core/performance/weekly-rescheduler";

function formatRelativeTimePt(isoStr: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000));
  if (diffSec < 60) return "Agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  return `${Math.floor(diffHours / 24)}d`;
}

const REPLY_CODES: PartnerNudgeCode[] = ["to_indo", "ja_fui", "tamo_junto"];

export function NotificationBell({
  proposals: _proposals = [],
}: {
  proposals?: RescheduleProposal[];
}) {
  void _proposals;
  const router = useRouter();
  const { isMobile } = useViewport();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState<CleanNotificationItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadFeed = () => {
    getCleanNotificationsFeed()
      .then((feed) => setItems(feed.items))
      .catch((err: unknown) => {
        return err instanceof Error ? err.message : "load_error";
      });
  };

  useEffect(() => {
    loadFeed();
  }, []);

  useEffect(() => {
    if (open) loadFeed();
  }, [open]);

  useEffect(() => {
    if (!open || isMobile) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, isMobile]);

  const unreadCount = items.filter((n) => !n.isRead).length;
  const hasRead = items.some((n) => n.isRead);

  const handleMarkRead = (item: CleanNotificationItem) => {
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    startTransition(async () => {
      await markCleanNotificationRead(item.id);
      if (item.actionUrl) {
        setOpen(false);
        router.push(item.actionUrl);
      }
    });
  };

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    startTransition(async () => {
      await markAllCleanNotificationsRead();
    });
  };

  const handleClearRead = () => {
    setItems((prev) => prev.filter((n) => !n.isRead));
    startTransition(async () => {
      await clearReadNotifications();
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
      setFeedback(`Respondido: "${PARTNER_NUDGE_PRESETS[code].shortLabelPt}"`);
      setTimeout(() => setFeedback(null), 2200);
    });
  };

  const listContent = (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-1.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isPending}
              className="h-8 px-2.5 rounded-full border border-line text-[11px] font-semibold text-foreground hover:border-lima inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck size={12} />
              <span>Marcar lidas</span>
            </button>
          )}
          {hasRead && (
            <button
              type="button"
              onClick={handleClearRead}
              disabled={isPending}
              className="h-8 px-2.5 rounded-full border border-line text-[11px] font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 size={12} />
              <span>Limpar lidas</span>
            </button>
          )}
        </div>
        <span className="text-[11px] text-muted t-data">{unreadCount} nova(s)</span>
      </div>

      {feedback && (
        <p className="rounded-xl border border-lima/45 bg-lima/10 px-3 py-2 text-xs font-semibold text-foreground">
          {feedback}
        </p>
      )}

      {items.length === 0 ? (
        <div className="py-8 text-center flex flex-col items-center gap-2">
          <span className="w-10 h-10 rounded-full bg-foreground/[0.05] text-muted flex items-center justify-center">
            <Bell size={17} />
          </span>
          <p className="text-sm font-semibold text-foreground">Tudo tranquilo por aqui</p>
          <p className="text-xs text-muted max-w-[240px]">
            Quando sua dupla, amigos ou CT mandarem um toque, aparece aqui e no push.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-h-[60dvh] overflow-y-auto pr-0.5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-3 flex flex-col gap-2 transition-colors ${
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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notificações ${unreadCount > 0 ? `(${unreadCount} novas)` : ""}`}
        aria-expanded={open}
        className="relative h-9 w-9 rounded-full border border-line bg-surface hover:bg-foreground/5 flex items-center justify-center text-muted hover:text-foreground transition-colors cursor-pointer shrink-0"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-lima text-grafite font-mono font-bold text-[9px] leading-none ring-2 ring-surface">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isMobile ? (
        <MobileBottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title="Avisos"
          accent="lima"
        >
          <div className="p-4">{listContent}</div>
        </MobileBottomSheet>
      ) : (
        open && (
          <div className="absolute right-0 top-11 w-[360px] bg-surface border border-line rounded-2xl shadow-2xl p-4 z-50 flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <h3 className="text-sm font-bold text-foreground">Avisos</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-foreground cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            {listContent}
          </div>
        )
      )}
    </div>
  );
}
