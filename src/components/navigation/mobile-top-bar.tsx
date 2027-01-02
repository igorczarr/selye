"use client";

import { useState, useTransition, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SignInButton, Show } from "@clerk/nextjs";
import { SelyeUserButton } from "@/components/navigation/selye-user-button";
import { SelyeMark } from "@/components/brand/logo";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";
import type { ActiveSessionPillInfo } from "@/components/navigation/bottom-pill";
import { startWorkout } from "@/actions/workout";
import {
  Sun,
  CalendarDays,
  Users,
  User,
  Plus,
  Trophy,
  ArrowLeft,
  Flame,
  Dumbbell,
  Play,
  MessageSquarePlus,
  Activity,
} from "lucide-react";

const CAPSULE_ITEMS = [
  { id: "hoje", label: "Hoje", href: "/", matchPrefixes: ["/"], icon: Sun },
  { id: "plano", label: "Plano", href: "/plano", matchPrefixes: ["/plano", "/calendario", "/treinos"], icon: CalendarDays },
  { id: "turma", label: "Turma", href: "/turma", matchPrefixes: ["/turma", "/equipes", "/comunidade"], icon: Users },
  { id: "eu", label: "Eu", href: "/perfil", matchPrefixes: ["/perfil", "/evolucao", "/performance", "/analytics", "/integracoes"], icon: User },
] as const;

const PRIMARY_ROUTES = new Set(["/", "/plano", "/turma", "/perfil"]);

interface MobileTopBarProps {
  activeSession?: ActiveSessionPillInfo | null;
  activeDaysInYear?: number;
  todayWorkout?: { title: string; routineId: string | null; subtitle: string } | null;
}

export function MobileTopBar({
  activeSession,
  activeDaysInYear = 0,
  todayWorkout = null,
}: MobileTopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickOpen, setQuickOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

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

  const handleStartWorkout = (title: string, programId?: string) => {
    startTransition(async () => {
      await startWorkout(title, programId);
      setQuickOpen(false);
      router.push("/");
      router.refresh();
    });
  };

  return (
    <>
      {/* Top Bar mobile limpa: marca/voltar + dias ativos + conta (sino dentro do avatar) */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-[180] pt-safe-header pointer-events-none bg-gradient-to-b from-background/92 via-background/55 to-transparent">
        <div className="h-[52px] px-3 flex items-center justify-between gap-2">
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

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <Link
              href="/perfil?aba=progresso"
              aria-label={`${activeDaysInYear} dias ativos no ano`}
              className="h-9 px-2.5 rounded-full selye-spatial-capsule inline-flex items-center gap-1.5 text-xs font-semibold text-foreground active:scale-95 transition-transform"
            >
              <Flame
                size={13}
                className={activeDaysInYear > 0 ? "text-accent-text" : "text-muted"}
              />
              <span className="t-data">{activeDaysInYear}</span>
            </Link>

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
                <SelyeUserButton />
              </Show>
            </Suspense>
          </div>
        </div>
      </header>

      {/* Dock Inferior Mobile: Pílula de sessão ativa + nav-pill + botão + */}
      <div className="lg:hidden fixed bottom-[max(14px,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-[185] flex flex-col items-center gap-2 max-w-[calc(100vw-20px)] pointer-events-none">
        {activeSession && pathname !== "/" && (
          <Link
            href="/"
            className="pointer-events-auto inline-flex items-center gap-2 px-3.5 h-9 rounded-full bg-noite/95 text-osso border border-lima/40 shadow-[var(--shadow-pill)] backdrop-blur-xl text-xs font-semibold active:scale-95 transition-transform"
          >
            <span className="w-2 h-2 rounded-full bg-lima animate-pulse shrink-0" />
            <span className="truncate max-w-[200px] text-lima">
              {activeSession.title}
            </span>
          </Link>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          <nav
            aria-label="Navegação principal"
            className="selye-spatial-capsule p-1.5 rounded-full flex items-center gap-1 shadow-[var(--shadow-pill)]"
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
                      ? "h-10 px-3.5 gap-1.5 bg-lima text-grafite font-semibold text-xs shadow-sm"
                      : "w-10 h-10 text-muted hover:text-foreground hover:bg-foreground/[0.06]"
                  }`}
                >
                  <Icon size={17} strokeWidth={active ? 2.3 : 1.9} className="shrink-0" />
                  {active ? (
                    <span className="whitespace-nowrap">{item.label}</span>
                  ) : (
                    <span className="sr-only">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            aria-label="Ação rápida"
            className="w-11 h-11 rounded-full bg-lima text-grafite border border-white/15 shadow-[var(--shadow-pill)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Bottom Sheet de Ação Rápida */}
      <MobileBottomSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title="Ação rápida"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-2.5">
          {/* Apenas o treino do dia para iniciar */}
          <div className="relative rounded-2xl border border-lima/45 bg-lima/[0.08] p-3.5 flex items-center justify-between gap-3 overflow-hidden">
            <span className="selye-rail bg-lima" aria-hidden="true" />
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-lima/25 text-accent-text flex items-center justify-center shrink-0">
                <Dumbbell size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-accent-text">
                  Treino de hoje
                </p>
                <p className="text-sm font-bold text-foreground truncate">
                  {todayWorkout?.title ?? "Treino de hoje"}
                </p>
                <p className="text-[11px] text-muted truncate">
                  {todayWorkout?.subtitle ?? "Iniciar treino livre"}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                handleStartWorkout(
                  todayWorkout?.title ?? "Treino de hoje",
                  todayWorkout?.routineId ?? undefined
                )
              }
              className="h-10 px-4 rounded-full bg-lima text-grafite text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Play size={12} />
              <span>{isPending ? "..." : "Iniciar"}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setQuickOpen(false);
              window.dispatchEvent(new CustomEvent("selye:open-quick-activity"));
            }}
            className="relative w-full min-h-[54px] px-4 py-3 rounded-2xl border border-line bg-foreground/[0.025] active:bg-foreground/[0.06] flex items-center gap-3 text-left transition-colors overflow-hidden cursor-pointer"
          >
            <span className="selye-rail bg-mineral" aria-hidden="true" />
            <span className="w-10 h-10 rounded-xl bg-foreground/8 text-foreground flex items-center justify-center shrink-0">
              <Activity size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                Registrar treino
              </p>
              <p className="text-xs text-muted mt-0.5 truncate">
                Areia, corrida, ciclismo, força e saúde
              </p>
            </div>
          </button>

          <Link
            href="/perfil?aba=jogos&novo=1"
            onClick={() => setQuickOpen(false)}
            className="relative w-full min-h-[54px] px-4 py-3 rounded-2xl border border-line bg-foreground/[0.025] active:bg-foreground/[0.06] flex items-center gap-3 text-left transition-colors overflow-hidden"
          >
            <span className="selye-rail bg-lima/70" aria-hidden="true" />
            <span className="w-10 h-10 rounded-xl bg-foreground/8 text-foreground flex items-center justify-center shrink-0">
              <Trophy size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                Registrar jogo ou baba
              </p>
              <p className="text-xs text-muted mt-0.5 truncate">
                Marque amigos, placar ou rachão
              </p>
            </div>
          </Link>

          <Link
            href="/perfil?aba=publicacoes"
            onClick={() => setQuickOpen(false)}
            className="relative w-full min-h-[54px] px-4 py-3 rounded-2xl border border-line bg-foreground/[0.025] active:bg-foreground/[0.06] flex items-center gap-3 text-left transition-colors overflow-hidden"
          >
            <span className="selye-rail bg-emerald-400" aria-hidden="true" />
            <span className="w-10 h-10 rounded-xl bg-foreground/8 text-foreground flex items-center justify-center shrink-0">
              <MessageSquarePlus size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-tight">
                Postar no meu perfil
              </p>
              <p className="text-xs text-muted mt-0.5 truncate">
                Compartilhe resultado, parceria ou foto
              </p>
            </div>
          </Link>
        </div>
      </MobileBottomSheet>
    </>
  );
}
