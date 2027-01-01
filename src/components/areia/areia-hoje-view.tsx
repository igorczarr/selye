"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import {
  completeAreiaTodayWorkout,
  submitAreiaCheckin,
} from "@/actions/areia-plan";
import { createOrGetDuplaInvite, sendPartnerReaction } from "@/actions/areia-dupla";
import type { AreiaHomeAndPlanSnapshot } from "@/actions/areia-types";
import {
  COURT_REACTION_LABELS,
  EMPTY_PAIN_MAP,
  PAIN_REGION_LABELS,
  type AreiaPainMap,
  type CourtReactionCode,
  type PainImpact,
  type PainRegion,
} from "@/core/areia/types";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

const PAIN_REGIONS: PainRegion[] = ["ombro", "lombar", "quadril_coxa", "joelho"];

export function AreiaHojeView({ data }: { data: AreiaHomeAndPlanSnapshot }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [rpe, setRpe] = useState(7);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [pingSent, setPingSent] = useState<string | null>(null);

  const [sleep, setSleep] = useState<1 | 2 | 3>(data.todayCheckin?.sleep ?? 2);
  const [body, setBody] = useState<1 | 2 | 3>(data.todayCheckin?.body ?? 2);
  const [painMap, setPainMap] = useState<AreiaPainMap>(
    data.todayCheckin?.painMap ?? EMPTY_PAIN_MAP
  );
  const [painImpact, setPainImpact] = useState<PainImpact>(
    data.todayCheckin?.painImpact ?? "none"
  );

  const firstName = data.userName.trim().split(/\s+/)[0] || "Atleta";
  const prescription = data.todayPrescription;
  const days = data.roadmap.daysUntil;
  const hasPainSelected = PAIN_REGIONS.some((r) => painMap[r] > 0);

  const handleSaveCheckin = () => {
    startTransition(async () => {
      await submitAreiaCheckin({
        sleep,
        body,
        painMap,
        painImpact: hasPainSelected ? (painImpact === "none" ? "discomfort" : painImpact) : "none",
      });
      setCheckinOpen(false);
      router.refresh();
    });
  };

  const handleCompleteWorkout = () => {
    startTransition(async () => {
      await completeAreiaTodayWorkout({
        title: prescription.titlePt,
        durationMinutes: prescription.durationMinutes,
        rpe,
        adjustedByPain: prescription.adjustedByPain,
      });
      setFinishOpen(false);
      router.refresh();
    });
  };

  const handleCopyDuplaInvite = () => {
    startTransition(async () => {
      const code = data.dupla.inviteCode ?? (await createOrGetDuplaInvite()).inviteCode;
      const url = `${window.location.origin}/turma?convite=${code}`;
      await navigator.clipboard.writeText(url).catch(() => {});
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2200);
      router.refresh();
    });
  };

  const handleReaction = (reaction: CourtReactionCode) => {
    startTransition(async () => {
      await sendPartnerReaction(reaction);
      setPingSent(COURT_REACTION_LABELS[reaction]);
      setTimeout(() => setPingSent(null), 2200);
    });
  };

  const cyclePainRegion = (region: PainRegion) => {
    setPainMap((prev) => {
      const nextVal = prev[region] === 0 ? 1 : prev[region] === 1 ? 2 : 0;
      return { ...prev, [region]: nextVal };
    });
  };

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      {/* Cabeçalho direto + contagem regressiva */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="t-h1">Bora, {firstName}</h1>
          <p className="text-xs text-muted mt-0.5">
            {data.championship ? (
              <>
                {data.championship.eventTitle} · {data.roadmap.currentPhase.labelPt}
              </>
            ) : (
              "Marque seu campeonato para montar o caminho"
            )}
          </p>
        </div>

        <Link
          href={data.championship ? "/plano" : "/onboarding"}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-lima/50 bg-lima/15 text-xs font-semibold text-foreground"
        >
          <Trophy size={13} className="text-accent-text" />
          <span className="t-data">
            {data.championship
              ? days > 0
                ? `${days}d`
                : days === 0
                  ? "Hoje"
                  : "Pós"
              : "Marcar"}
          </span>
        </Link>
      </header>

      {/* Banner discreto se onboarding pendente */}
      {!data.onboardingCompleted && (
        <Link
          href="/onboarding"
          className="card px-4 py-3 border-lima/50 bg-lima/10 flex items-center justify-between gap-3"
        >
          <span className="text-sm font-semibold text-foreground">
            Configurar esporte, campeonato e dupla
          </span>
          <ArrowRight size={16} className="text-accent-text shrink-0" />
        </Link>
      )}

      {/* Card principal: O que fazer hoje */}
      <section className="rounded-3xl p-5 sm:p-6 bg-noite text-osso border border-white/10 shadow-[var(--shadow-lg)] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-lima">
            <Sparkles size={13} />
            {prescription.headlinePt}
          </span>
          <span className="inline-flex items-center gap-1 text-xs t-data text-nevoa">
            <Clock size={13} />
            {prescription.durationMinutes} min
          </span>
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
            {prescription.titlePt}
          </h2>
          <p className="text-sm text-nevoa mt-1">{prescription.subtitlePt}</p>
        </div>

        <ul className="flex flex-col gap-2 pt-0.5">
          {prescription.blocks.map((block) => (
            <li
              key={block}
              className="flex items-center gap-2.5 text-sm text-osso/95"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-lima shrink-0" />
              <span>{block}</span>
            </li>
          ))}
        </ul>

        {prescription.professionalCareNotePt && (
          <p className="rounded-xl bg-white/8 border border-white/10 px-3 py-2 text-xs text-osso/90">
            {prescription.professionalCareNotePt}
          </p>
        )}

        <div className="flex flex-col gap-2 pt-1">
          {data.trainedToday ? (
            <div className="h-12 rounded-full bg-lima/20 border border-lima/40 text-lima text-sm font-semibold flex items-center justify-center gap-2">
              <Check size={17} strokeWidth={2.5} />
              <span>Treino de hoje feito</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFinishOpen(true)}
              className="h-12 rounded-full bg-lima text-grafite text-sm font-bold flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Marcar treino feito</span>
              <ArrowRight size={16} />
            </button>
          )}
          <div className="flex items-center justify-between text-xs text-nevoa px-1">
            <Link href="/plano" className="hover:text-white transition-colors">
              Ver semana no plano
            </Link>
            <Link href="/treinos" className="hover:text-white transition-colors">
              Minhas fichas
            </Link>
          </div>
        </div>
      </section>

      {/* Check-in rápido (2 toques + mapa de dor privado) */}
      <section className="card p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-foreground">
            {data.todayCheckin ? "Check-in de hoje salvo" : "Pronto pra areia?"}
          </h3>
          <p className="text-xs text-muted mt-0.5 flex items-center gap-1">
            <ShieldCheck size={12} className="shrink-0" />
            <span>
              {data.todayCheckin?.adjustedWorkout
                ? "Plano ajustado. Sua dor fica só com você."
                : "2 toques · dor sempre privada"}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCheckinOpen(true)}
          className="btn btn-primary h-10 px-4 rounded-full text-xs font-semibold shrink-0"
        >
          {data.todayCheckin ? "Ajustar" : "Check-in"}
        </button>
      </section>

      {/* Como está a dupla */}
      <section className="card p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-full bg-lima/20 text-accent-text flex items-center justify-center shrink-0">
              <Users size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Sua dupla</p>
              <p className="text-sm font-bold text-foreground truncate">
                {data.dupla.partner
                  ? `${data.dupla.partner.partnerFirstName} · ${data.dupla.partner.statusLabelPt}`
                  : "Convide seu parceiro de quadra"}
              </p>
            </div>
          </div>

          {!data.dupla.partner && (
            <button
              type="button"
              onClick={handleCopyDuplaInvite}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full border border-line text-xs font-semibold text-foreground hover:bg-foreground/5 cursor-pointer shrink-0"
            >
              {inviteCopied ? <Check size={13} /> : <Copy size={13} />}
              <span>{inviteCopied ? "Copiado" : "Convidar"}</span>
            </button>
          )}
        </div>

        {data.dupla.partner && (
          <div className="flex items-center gap-2 flex-wrap">
            {(["bora", "voou", "tamo_junto"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleReaction(code)}
                disabled={isPending}
                className="h-9 px-3.5 rounded-full border border-line bg-surface hover:border-lima text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                {COURT_REACTION_LABELS[code]}
              </button>
            ))}
            {pingSent && (
              <span className="text-xs text-accent-text font-semibold ml-1">
                Enviado: {pingSent}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Bottom Sheet: Check-in de areia */}
      <MobileBottomSheet
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        title="Pronto pra areia?"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-muted">Sono</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { v: 1, label: "Ruim" },
                  { v: 2, label: "Ok" },
                  { v: 3, label: "Zerado" },
                ] as const
              ).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setSleep(o.v)}
                  className={`min-h-[44px] rounded-xl border text-sm font-semibold cursor-pointer ${
                    sleep === o.v ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-muted">Corpo</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { v: 1, label: "Travado" },
                  { v: 2, label: "Ok" },
                  { v: 3, label: "Solto" },
                ] as const
              ).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setBody(o.v)}
                  className={`min-h-[44px] rounded-xl border text-sm font-semibold cursor-pointer ${
                    body === o.v ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-muted">
              Algum incômodo? (toque para alternar · privado)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PAIN_REGIONS.map((region) => {
                const sev = painMap[region];
                const tone =
                  sev === 2
                    ? "border-red-400 bg-red-500/12 text-foreground"
                    : sev === 1
                      ? "border-amber-400 bg-amber-400/15 text-foreground"
                      : "border-line bg-surface text-muted";
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => cyclePainRegion(region)}
                    className={`min-h-[46px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${tone}`}
                  >
                    <span>{PAIN_REGION_LABELS[region]}</span>
                    <span>{sev === 0 ? "Zero" : sev === 1 ? "Leve" : "Forte"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {hasPainSelected && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-muted">Afetou o treino?</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "discomfort", label: "Só incômodo" },
                    { id: "affected_training", label: "Afetou" },
                    { id: "stopped", label: "Parei" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPainImpact(item.id)}
                    className={`min-h-[42px] px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      painImpact === item.id ? "bg-foreground text-background border-foreground" : "bg-surface border-line text-muted"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveCheckin}
            disabled={isPending}
            className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
          >
            {isPending ? "Ajustando plano..." : "Salvar e ajustar hoje"}
          </button>
        </div>
      </MobileBottomSheet>

      {/* Bottom Sheet: Concluir treino de hoje */}
      <MobileBottomSheet
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title="Como foi o treino?"
        accent="lima"
      >
        <div className="p-4 flex flex-col gap-4">
          <p className="text-sm text-muted">{prescription.titlePt}</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { v: 4, label: "Leve" },
              { v: 6, label: "Bom" },
              { v: 8, label: "Forte" },
              { v: 9, label: "Puxado" },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setRpe(opt.v)}
                className={`min-h-[48px] rounded-xl border text-xs font-bold cursor-pointer ${
                  rpe === opt.v ? "bg-lima text-grafite border-lima" : "bg-surface border-line text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCompleteWorkout}
            disabled={isPending}
            className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
          >
            {isPending ? "Salvando..." : "Fechar treino de hoje"}
          </button>
        </div>
      </MobileBottomSheet>
    </div>
  );
}
