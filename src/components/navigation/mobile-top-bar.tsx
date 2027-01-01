"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SignInButton, Show, UserButton } from "@clerk/nextjs";
import { SelyeMark } from "@/components/brand/logo";
import { NotificationBell } from "@/components/navigation/notification-bell";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import type { ActiveSessionPillInfo } from "@/components/navigation/bottom-pill";
import type { RescheduleProposal } from "@/core/performance/weekly-rescheduler";
import {
  Sun,
  CalendarDays,
  Users,
  User,
  Plus,
  Trophy,
  ArrowUpRight,
  ArrowLeft,
} from "lucide-react";

const CAPSULE_ITEMS = [
  {
    id: "hoje",
    label: "Hoje",
    href: "/",
    matchPrefixes: ["/"],
    icon: Sun,
  },
  {
    id: "plano",
    label: "Plano",
    href: "/plano",
    matchPrefixes: ["/plano", "/calendario", "/treinos"],
    icon: CalendarDays,
  },
  {
    id: "turma",
    label: "Turma",
    href: "/turma",
    matchPrefixes: ["/turma", "/equipes", "/comunidade"],
    icon: Users,
  },
  {
    id: "eu",
    label: "Eu",
    href: "/perfil",
    matchPrefixes: [
      "/perfil",
      "/evolucao",
      "/performance",
      "/analytics",
      "/integracoes",
    ],
    icon: User,
  },
] as const;

const PRIMARY_ROUTES = new Set(["/", "/plano", "/turma", "/perfil"]);

interface MobileTopBarProps {
  activeSession?: ActiveSessionPillInfo | null;
  notifications?: RescheduleProposal[];
}

export function MobileTopBar({
  activeSession,
  notifications = [],
}: MobileTopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickOpen, setQuickOpen] = useState(false);

  const isPrimaryRoute = PRIMARY_ROUTES.has(pathname);

  const isTabActive = (item: (typeof CAPSULE_ITEMS)[number]) => {
    if (item.href === "/") return pathname === "/";
    return item.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  };

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <>
      <header className="lg:hidden fixed top-0 inset-x-0 z-[180] pt-safe-header pointer-events-none bg-gradient-to-b from-background/92 via-background/55 to-transparent">
        <div className="h-[52px] px-3 flex items-center justify-between gap-2">
          {/* Esquerda: Marca Selye (primárias) ou Voltar (sub-rotas) */}
          <div className="pointer-events-auto flex items-center shrink-0">
            {isPrimaryRoute ? (
              <Link
                href="/"
                aria-label="Selye — Início"
                className="w-9 h-9 rounded-full selye-spatial-capsule flex items-center justify-center active:scale-95 transition-transform"
              >
                <SelyeMark size={20} className="text-foreground" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Voltar"
                className="w-9 h-9 rounded-full selye-spatial-capsule flex items-center justify-center text-foreground active:scale-95 transition-transform cursor-pointer"
              >
                <ArrowLeft size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>

          {/* Centro: Cápsula Espacial (inativa = ícone | ativa = ícone + rótulo) */}
          <nav
            aria-label="Navegação principal"
            className="pointer-events-auto selye-spatial-capsule p-1 rounded-full flex items-center gap-1"
          >
            {CAPSULE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isTabActive(item);

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full flex items-center justify-center transition-all duration-150 active:scale-95 select-none shrink-0 ${
                    active
                      ? "h-9 px-3 gap-1.5 bg-lima text-grafite font-semibold text-xs shadow-sm"
                      : "w-9 h-9 text-muted hover:text-foreground hover:bg-foreground/[0.06]"
                  }`}
                >
                  <Icon
                    size={16}
                    strokeWidth={active ? 2.3 : 1.9}
                    className="shrink-0"
                  />
                  {active ? (
                    <span className="whitespace-nowrap">{item.label}</span>
                  ) : (
                    <span className="sr-only">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Direita: Notificações + Avatar */}
          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <NotificationBell proposals={notifications} />

            <Suspense fallback={<div className="w-9 h-9 rounded-full skeleton" />}>
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="h-9 px-3 rounded-full selye-spatial-capsule text-xs font-semibold text-foreground active:scale-95 transition-transform cursor-pointer"
                  >
                    Entrar
                  </button>
                </SignInButton>
              </Show>
              <Show when="signed-in">
                <UserButton
                  appearance={{
                    elements: {
                      userButtonAvatarBox:
                        "w-9 h-9 rounded-full border border-line shadow-sm",
                      userButtonPopoverFooter: "hidden",
                    },
                  }}
                />
              </Show>
            </Suspense>
          </div>
        </div>
      </header>

      {/* Pílula flutuante de sessão de treino ativa */}
      {activeSession && pathname !== "/" && (
        <Link
          href="/"
          className="lg:hidden fixed left-4 bottom-[calc(24px+env(safe-area-inset-bottom,0px))] z-[185] inline-flex items-center gap-2 px-3.5 h-10 rounded-full bg-noite/95 text-osso border border-lima/40 shadow-[var(--shadow-pill)] backdrop-blur-xl text-xs font-semibold active:scale-95 transition-transform"
        >
          <span className="w-2 h-2 rounded-full bg-lima animate-pulse shrink-0" />
          <span className="truncate max-w-[190px] text-lima">
            {activeSession.title}
          </span>
        </Link>
      )}

      {/* FAB Flutuante (Ação Rápida) */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label="Ação rápida"
        className="lg:hidden fixed right-4 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-[185] w-[52px] h-[52px] rounded-full bg-lima text-grafite border border-white/15 shadow-[var(--shadow-pill)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
      >
        <Plus size={22} strokeWidth={2.5} />
      </button>

      {/* Bottom Sheet de Ação Rápida */}
      <MobileBottomSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title="Ação rápida"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-2.5">
          <Link
            href="/perfil?aba=jogos&novo=1"
            onClick={() => setQuickOpen(false)}
            className="relative w-full min-h-[56px] px-4 py-3 rounded-2xl border border-line bg-foreground/[0.025] active:bg-foreground/[0.06] flex items-center gap-3 text-left transition-colors overflow-hidden"
          >
            <span className="selye-rail bg-lima" aria-hidden="true" />
            <span className="w-10 h-10 rounded-xl bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
              <Trophy size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                Registrar jogo (20s)
              </p>
              <p className="text-xs text-muted mt-0.5 truncate">
                Dupla, resultado e esforço na areia
              </p>
            </div>
          </Link>

          <Link
            href="/perfil?aba=salto"
            onClick={() => setQuickOpen(false)}
            className="relative w-full min-h-[56px] px-4 py-3 rounded-2xl border border-line bg-foreground/[0.025] active:bg-foreground/[0.06] flex items-center gap-3 text-left transition-colors overflow-hidden"
          >
            <span className="selye-rail bg-emerald-400" aria-hidden="true" />
            <span className="w-10 h-10 rounded-xl bg-foreground/8 text-foreground flex items-center justify-center shrink-0">
              <ArrowUpRight size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                Medir meu salto
              </p>
              <p className="text-xs text-muted mt-0.5 truncate">
                Vídeo em câmera lenta e card
              </p>
            </div>
          </Link>

          <Link
            href="/plano"
            onClick={() => setQuickOpen(false)}
            className="relative w-full min-h-[56px] px-4 py-3 rounded-2xl border border-line bg-foreground/[0.025] active:bg-foreground/[0.06] flex items-center gap-3 text-left transition-colors overflow-hidden"
          >
            <span className="selye-rail bg-mineral" aria-hidden="true" />
            <span className="w-10 h-10 rounded-xl bg-foreground/8 text-foreground flex items-center justify-center shrink-0">
              <CalendarDays size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                Ver plano do campeonato
              </p>
              <p className="text-xs text-muted mt-0.5 truncate">
                Fases, contagem e semana no CT
              </p>
            </div>
          </Link>
        </div>
      </MobileBottomSheet>
    </>
  );
}
