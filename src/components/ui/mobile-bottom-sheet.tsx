"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

type SheetAccent = "lima" | "emerald" | "amber" | "rose";

const ACCENT_BAR_CLASS: Record<SheetAccent, string> = {
  lima: "bg-lima",
  emerald: "bg-emerald-400",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
};

let activeSheetCount = 0;

const emptySubscribe = () => () => {};
const getIsClient = () => true;
const getIsServer = () => false;

interface MobileBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  accent?: SheetAccent;
  headerExtra?: ReactNode;
  keepMounted?: boolean;
  children: ReactNode;
}

export function MobileBottomSheet({
  open,
  onClose,
  title,
  subtitle,
  accent = "lima",
  headerExtra,
  keepMounted = false,
  children,
}: MobileBottomSheetProps) {
  const isClient = useSyncExternalStore(emptySubscribe, getIsClient, getIsServer);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Fecha automaticamente ao trocar de rota (inclusive gesto Voltar)
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (open) onCloseRef.current();
    }
  }, [pathname, open]);

  // Trava scroll do fundo com contador global + fecha em Escape
  useEffect(() => {
    if (!open || !isClient) return;

    activeSheetCount += 1;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      activeSheetCount = Math.max(0, activeSheetCount - 1);
      if (activeSheetCount === 0) {
        html.style.overflow = prevHtmlOverflow || "";
        body.style.overflow = prevBodyOverflow || "";
      }
    };
  }, [open, isClient]);

  if (!isClient) return null;
  if (!keepMounted && !open) return null;

  return createPortal(
    <div
      style={{ display: open ? "flex" : "none" }}
      className="fixed inset-0 z-[450] items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Painel"}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-noite/75 backdrop-blur-md transition-opacity duration-200"
      />

      <section className="relative z-10 w-full max-w-[540px] max-h-[88dvh] rounded-t-[28px] bg-surface border-t border-x border-line shadow-[0_-24px_60px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden pb-safe selye-sheet-panel">
        <div
          className={`h-[2px] w-full shrink-0 ${ACCENT_BAR_CLASS[accent]}`}
          aria-hidden="true"
        />
        <div
          className="w-10 h-1 rounded-full bg-foreground/20 mx-auto mt-2.5 mb-1 shrink-0"
          aria-hidden="true"
        />

        {(title || headerExtra) && (
          <header className="px-4 pt-1.5 pb-3 flex items-center justify-between gap-3 border-b border-line shrink-0">
            <div className="min-w-0 flex flex-col gap-0.5">
              {title && (
                <h2 className="text-[17px] font-bold tracking-tight text-foreground leading-tight truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <span className="text-[11px] font-medium text-muted truncate">
                  {subtitle}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerExtra}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar painel"
                className="w-10 h-10 rounded-full bg-foreground/[0.05] active:bg-foreground/[0.12] border border-line text-muted hover:text-foreground flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            </div>
          </header>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </section>
    </div>,
    document.body
  );
}
