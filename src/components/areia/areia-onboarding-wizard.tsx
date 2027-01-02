"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Copy,
  Trophy,
  Users,
} from "lucide-react";
import { saveAreiaChampionship } from "@/actions/areia-plan";
import { createOrGetDuplaInvite } from "@/actions/areia-dupla";
import {
  diffDaysBetweenLocalDates,
  resolveChampionshipPhase,
} from "@/core/areia/championship-planner";
import type { ChampionshipPriority, SandSportCode } from "@/core/areia/types";

const WEEK_DAYS = [
  { jsDay: 1, label: "Seg" },
  { jsDay: 2, label: "Ter" },
  { jsDay: 3, label: "Qua" },
  { jsDay: 4, label: "Qui" },
  { jsDay: 5, label: "Sex" },
  { jsDay: 6, label: "Sáb" },
  { jsDay: 0, label: "Dom" },
] as const;

function defaultDatePlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function AreiaOnboardingWizard({
  initialSandSport = "beach_volleyball",
  initialTodayStr,
}: {
  initialSandSport?: SandSportCode;
  initialTodayStr: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isPending, startTransition] = useTransition();

  const [sandSports, setSandSports] = useState<SandSportCode[]>([initialSandSport]);
  const [eventTitle, setEventTitle] = useState("Próximo campeonato");
  const [targetDate, setTargetDate] = useState(() => defaultDatePlusDays(42));
  const [priority, setPriority] = useState<ChampionshipPriority>("principal");
  const [ctDays, setCtDays] = useState<number[]>([2, 4]);
  const [physicalTarget, setPhysicalTarget] = useState<number>(2);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [createdInvite, setCreatedInvite] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewPhase = useMemo(() => {
    const days = diffDaysBetweenLocalDates(initialTodayStr, targetDate);
    return {
      days,
      phase: resolveChampionshipPhase(days, priority),
    };
  }, [initialTodayStr, targetDate, priority]);

  const toggleCtDay = (jsDay: number) => {
    setCtDays((prev) =>
      prev.includes(jsDay) ? prev.filter((d) => d !== jsDay) : [...prev, jsDay]
    );
  };

  const suggestedPhysicalDays = useMemo(() => {
    const free = WEEK_DAYS.map((d) => d.jsDay).filter((d) => !ctDays.includes(d));
    const pool = free.length >= physicalTarget ? free : WEEK_DAYS.map((d) => d.jsDay);
    return pool.slice(0, physicalTarget);
  }, [ctDays, physicalTarget]);

  const handleGenerateInvite = () => {
    startTransition(async () => {
      const res = await createOrGetDuplaInvite();
      setCreatedInvite(res.inviteCode);
    });
  };

  const handleCopyInvite = async () => {
    if (!createdInvite) return;
    const url = `${window.location.origin}/turma?convite=${createdInvite}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleSandSport = (code: SandSportCode) => {
    setSandSports((prev) => {
      if (prev.includes(code)) {
        return prev.length === 1 ? prev : prev.filter((s) => s !== code);
      }
      return [...prev, code];
    });
  };

  const handleFinish = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await saveAreiaChampionship({
        sandSport: sandSports[0],
        sandSports,
        eventTitle: eventTitle.trim() || "Próximo campeonato",
        targetDate,
        priority,
        ctDays,
        physicalDays: suggestedPhysicalDays,
        inviteCode: inviteCodeInput.trim() || undefined,
        markOnboardingComplete: true,
      });
      if (res.inviteResult && !res.inviteResult.ok) {
        setErrorMsg(res.inviteResult.error || "Código de convite inválido.");
        return;
      }
      router.push("/");
      router.refresh();
    });
  };

  return (
    <div className="max-w-lg mx-auto flex flex-col gap-6 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="t-label">Passo {step} de 4</span>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx <= step ? "w-7 bg-lima" : "w-3 bg-border"
              }`}
            />
          ))}
        </div>
      </div>

      {step === 1 && (
        <section className="card p-6 flex flex-col gap-5">
          <div>
            <h1 className="t-h1">Qual é a sua praia?</h1>
            <p className="text-sm text-muted mt-1.5">
              Escolha um esporte ou os dois. Depois fica salvo na sua conta.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {(
              [
                {
                  code: "footvolley",
                  title: "Futevôlei",
                  sub: "Quadril, coxa, salto e fôlego para fechar o set",
                },
                {
                  code: "beach_volleyball",
                  title: "Vôlei de Praia",
                  sub: "Salto, ombro firme e perna fresca no campeonato",
                },
              ] as const
            ).map((opt) => {
              const active = sandSports.includes(opt.code);
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => toggleSandSport(opt.code)}
                  className={`min-h-[76px] p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    active
                      ? "border-lima bg-lima/15 shadow-sm"
                      : "border-line bg-surface hover:border-mineral"
                  }`}
                >
                  <div>
                    <p className="text-base font-bold text-foreground">{opt.title}</p>
                    <p className="text-xs text-muted mt-0.5">{opt.sub}</p>
                  </div>
                  {active && (
                    <span className="w-7 h-7 rounded-full bg-lima text-grafite flex items-center justify-center shrink-0">
                      <Check size={16} strokeWidth={2.5} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
          >
            <span>Continuar</span>
            <ArrowRight size={16} />
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="card p-6 flex flex-col gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text mb-1">
              <Trophy size={14} />
              <span>Sua data-alvo</span>
            </div>
            <h1 className="t-h1">Quando é o próximo campeonato?</h1>
            <p className="text-sm text-muted mt-1.5">
              Montamos o caminho de trás para frente até o dia do jogo.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">Nome do torneio</span>
              <input
                type="text"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Ex.: Etapa Feira Open"
                className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-muted">Data</span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground t-data"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {(
                [
                  { id: "principal", label: "Principal", sub: "Afinar mais forte" },
                  { id: "preparatorio", label: "Preparatório", sub: "Segue no embalo" },
                ] as const
              ).map((p) => {
                const active = priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`min-h-[58px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active ? "border-lima bg-lima/15" : "border-line bg-surface"
                    }`}
                  >
                    <p className="text-sm font-bold text-foreground">{p.label}</p>
                    <p className="text-[11px] text-muted">{p.sub}</p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setEventTitle("Ciclo de base");
                setTargetDate(defaultDatePlusDays(42));
                setPriority("preparatorio");
              }}
              className="text-xs font-medium text-accent-text underline-offset-2 hover:underline text-left cursor-pointer pt-1"
            >
              Ainda sem data? Montar base de 6 semanas
            </button>
          </div>

          <div className="rounded-2xl border border-line bg-foreground/[0.03] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarDays size={16} className="text-accent-text shrink-0" />
              <span className="text-xs font-medium text-foreground truncate">
                Você já entra em <strong>{previewPhase.phase.labelPt}</strong>
              </span>
            </div>
            <span className="t-data text-xs text-muted shrink-0">
              {Math.max(0, previewPhase.days)}d
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="btn btn-ghost h-12 px-4 rounded-full"
              aria-label="Voltar"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="btn btn-primary h-12 rounded-full text-sm font-semibold flex-1"
            >
              <span>Continuar</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="card p-6 flex flex-col gap-5">
          <div>
            <h1 className="t-h1">Quais dias você já vai pra areia?</h1>
            <p className="text-sm text-muted mt-1.5">
              Marque seus dias no CT ou jogo. Encaixamos o físico sem atrapalhar a quadra.
            </p>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {WEEK_DAYS.map((day) => {
              const active = ctDays.includes(day.jsDay);
              return (
                <button
                  key={day.jsDay}
                  type="button"
                  onClick={() => toggleCtDay(day.jsDay)}
                  aria-pressed={active}
                  className={`min-h-[48px] rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-lima text-grafite border-lima"
                      : "bg-surface border-line text-muted hover:text-foreground"
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-muted">
              Treinos físicos curtos por semana (20–35 min)
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setPhysicalTarget(count)}
                  className={`min-h-[44px] rounded-xl border t-data text-sm font-bold cursor-pointer ${
                    physicalTarget === count
                      ? "bg-foreground text-background border-foreground"
                      : "bg-surface border-line text-muted"
                  }`}
                >
                  {count}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="btn btn-ghost h-12 px-4 rounded-full"
              aria-label="Voltar"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="btn btn-primary h-12 rounded-full text-sm font-semibold flex-1"
            >
              <span>Continuar</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="card p-6 flex flex-col gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text mb-1">
              <Users size={14} />
              <span>Sua dupla</span>
            </div>
            <h1 className="t-h1">Quer chamar sua dupla agora?</h1>
            <p className="text-sm text-muted mt-1.5">
              Vocês dividem a contagem até o campeonato. Cada um vê se o outro treinou — dor fica sempre privada.
            </p>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">
              Tem código da dupla? (opcional)
            </span>
            <input
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
              placeholder="Ex.: DUPLA-4F8A21"
              className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground t-data"
            />
          </label>

          {!createdInvite ? (
            <button
              type="button"
              onClick={handleGenerateInvite}
              disabled={isPending}
              className="btn btn-ghost h-11 rounded-full text-xs font-semibold border border-line"
            >
              Gerar link de convite para minha dupla
            </button>
          ) : (
            <div className="rounded-2xl border border-lima/50 bg-lima/10 px-4 py-3 flex items-center justify-between gap-2">
              <span className="t-data text-sm font-bold text-foreground">
                {createdInvite}
              </span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full bg-noite text-osso text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? "Copiado" : "Copiar link"}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="btn btn-ghost h-12 px-4 rounded-full"
              aria-label="Voltar"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onClick={handleFinish}
              disabled={isPending}
              className="btn btn-primary h-12 rounded-full text-sm font-semibold flex-1"
            >
              {isPending ? "Montando plano..." : "Ir para o treino de hoje"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
