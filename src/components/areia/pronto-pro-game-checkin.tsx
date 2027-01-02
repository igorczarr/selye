"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Activity, Moon, Sun, Target } from "lucide-react";
import { submitAreiaCheckin } from "@/actions/areia-checkin";
import {
  ALL_PAIN_REGIONS,
  EMPTY_PAIN_MAP,
  PAIN_REGION_GROUPS,
  PAIN_REGION_LABELS,
  type AreiaCheckinPayload,
  type AreiaPainMap,
  type PainImpact,
  type PainRegion,
} from "@/core/areia/types";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

const DIMENSIONS = [
  { key: "sleep", label: "Sono", icon: Moon, low: "Curto", high: "Ótimo" },
  { key: "energy", label: "Energia", icon: Activity, low: "Baixa", high: "Alta" },
  { key: "body", label: "Corpo", icon: Sun, low: "Cansado", high: "Solto" },
  { key: "focus", label: "Foco", icon: Target, low: "Disperso", high: "Ligado" },
] as const;

export function ProntoProGameCheckinCard({
  todayCheckin,
  adjustmentReasonPt,
  open: controlledOpen,
  onOpenChange,
  hideCard = false,
}: {
  todayCheckin: AreiaCheckinPayload | null;
  adjustmentReasonPt?: string | null;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  hideCard?: boolean;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = typeof controlledOpen === "boolean" ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setInternalOpen(next);
  };
  const [isPending, startTransition] = useTransition();

  const [sleep, setSleep] = useState<number>(todayCheckin?.sleep ?? 4);
  const [energy, setEnergy] = useState<number>(todayCheckin?.energy ?? 4);
  const [body, setBody] = useState<number>(todayCheckin?.body ?? 4);
  const [focus, setFocus] = useState<number>(todayCheckin?.focus ?? 4);

  const initialHasPain = todayCheckin
    ? ALL_PAIN_REGIONS.some((r) => todayCheckin.painMap[r] > 0)
    : false;
  const [showPainMap, setShowPainMap] = useState(initialHasPain);
  const [painMap, setPainMap] = useState<AreiaPainMap>(
    todayCheckin?.painMap ?? EMPTY_PAIN_MAP
  );
  const [painImpact, setPainImpact] = useState<PainImpact>(
    todayCheckin?.painImpact ?? "none"
  );
  const [painNote, setPainNote] = useState(todayCheckin?.painNote ?? "");

  const hasPainSelected = ALL_PAIN_REGIONS.some((r) => painMap[r] > 0);
  const selectedPainCount = ALL_PAIN_REGIONS.filter((r) => painMap[r] > 0).length;

  const avgScore = Math.round((sleep * 0.3 + energy * 0.25 + body * 0.25 + focus * 0.2) * 20);

  const values = { sleep, energy, body, focus };
  const setters = { sleep: setSleep, energy: setEnergy, body: setBody, focus: setFocus };

  const cyclePainRegion = (region: PainRegion) => {
    setPainMap((prev) => ({
      ...prev,
      [region]: prev[region] === 0 ? 1 : prev[region] === 1 ? 2 : 0,
    }));
  };

  const handleSave = () => {
    startTransition(async () => {
      await submitAreiaCheckin({
        sleep,
        energy,
        body,
        focus,
        painMap,
        painImpact: hasPainSelected ? (painImpact === "none" ? "discomfort" : painImpact) : "none",
        painNote: painNote.trim() || undefined,
      });
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {!hideCard && (
        <section className="card p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-foreground">
                {todayCheckin ? "Check-in de hoje feito" : "Pronto pro game?"}
              </h2>
              <p className="text-xs text-muted mt-0.5 flex items-center gap-1.5">
                <Activity size={13} className="text-accent-text shrink-0" />
                <span className="truncate">
                  {todayCheckin
                    ? `Sono ${todayCheckin.sleep} · Energia ${todayCheckin.energy} · Corpo ${todayCheckin.body} · Foco ${todayCheckin.focus}`
                    : "Check-in diário · histórico físico opcional"}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="btn btn-primary h-10 px-4 rounded-full text-xs font-semibold shrink-0"
            >
              {todayCheckin ? "Ajustar" : "Check-in"}
            </button>
          </div>

          {adjustmentReasonPt && (
            <p className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2 text-xs text-foreground">
              {adjustmentReasonPt} (Você decide se segue sua ficha ou adapta.)
            </p>
          )}
        </section>
      )}

      <MobileBottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Pronto pro game?"
        accent="lima"
        headerExtra={
          <span className="t-data px-2.5 py-1 rounded-lg bg-noite text-lima text-xs font-bold">
            {avgScore}%
          </span>
        }
      >
        <div className="p-4 flex flex-col gap-3.5">
          <div className="flex flex-col gap-2">
            {DIMENSIONS.map((dim) => {
              const Icon = dim.icon;
              const current = values[dim.key];
              return (
                <div
                  key={dim.key}
                  className="rounded-2xl border border-line px-3 py-2.5 bg-foreground/[0.02] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon size={15} className="text-accent-text shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-foreground block leading-tight">
                        {dim.label}
                      </span>
                      <span className="text-[10px] text-muted">
                        1 {dim.low} · 5 {dim.high}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={current === n}
                        onClick={() => setters[dim.key](n)}
                        className={`w-9 h-9 rounded-lg border t-data text-xs font-bold cursor-pointer transition-all ${
                          current === n
                            ? "bg-lima text-grafite border-lima"
                            : "bg-surface border-line text-muted hover:text-foreground"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dores específicas — totalmente opcional e recolhido por padrão */}
          <div className="rounded-2xl border border-line overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPainMap((v) => !v)}
              className="w-full px-3.5 py-3 flex items-center justify-between gap-2 bg-foreground/[0.02] text-left cursor-pointer"
            >
              <div>
                <span className="text-xs font-bold text-foreground block">
                  Sentiu algum incômodo hoje? (opcional)
                </span>
                <span className="text-[11px] text-muted">
                  {selectedPainCount > 0
                    ? `${selectedPainCount} região(ões) marcada(s) · privado`
                    : "Só abra se quiser registrar região específica"}
                </span>
              </div>
              {showPainMap ? <span className="text-xs text-muted">−</span> : <span className="text-xs text-muted">+</span>}
            </button>

            {showPainMap && (
              <div className="p-3.5 flex flex-col gap-3 border-t border-line">
                {PAIN_REGION_GROUPS.map((group) => (
                  <div key={group.id} className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      {group.labelPt}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {group.regions.map((region) => {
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
                            className={`min-h-[40px] px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1 cursor-pointer ${tone}`}
                          >
                            <span className="truncate">{PAIN_REGION_LABELS[region]}</span>
                            <span className="shrink-0">{sev === 0 ? "—" : sev === 1 ? "Leve" : "Forte"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {hasPainSelected && (
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "discomfort", label: "Só incômodo" },
                          { id: "affected_training", label: "Afetou" },
                          { id: "stopped", label: "Parei" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPainImpact(opt.id)}
                          className={`min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer ${
                            painImpact === opt.id
                              ? "bg-foreground text-background border-foreground"
                              : "bg-surface border-line text-muted"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={painNote}
                      onChange={(e) => setPainNote(e.target.value)}
                      placeholder="Nota só sua (opcional, ex.: lado direito após bloqueio)"
                      className="h-10 px-3 rounded-xl border border-line bg-background text-base text-foreground"
                    />
                  </>
                )}

                <p className="text-[11px] text-muted">
                  Sua dor fica só com você — nunca aparece na dupla, turma ou ranking.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
          >
            {isPending ? "Salvando..." : "Salvar check-in"}
          </button>
        </div>
      </MobileBottomSheet>
    </>
  );
}
