"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Activity, Check, Lock, Play, Plus, X } from "lucide-react";
import {
  registerCategorizedTrainingAction,
  startCategorizedLiveTrainingAction,
} from "@/actions/areia-training-log";
import {
  COURT_INTENSITY_LABELS,
  MUSCLE_FOCUS_LABELS,
  TRAINING_CATEGORIES,
  formatCardioPaceOrSpeed,
  getTrainingCategory,
  type CourtIntensityCode,
  type MuscleFocusCode,
  type TrainingCategoryCode,
} from "@/core/areia/training-categories";
import { calculateUnifiedSessionLoad } from "@/core/performance/training-load";
import { ModalPortal } from "@/components/ui/modal-portal";
import { getLocalTodayDateStr } from "@/lib/date";

const EFFORT_LEVELS = [
  { value: 4, label: "Leve" },
  { value: 6, label: "Bom" },
  { value: 8, label: "Forte" },
  { value: 9, label: "Intenso" },
  { value: 10, label: "Máx." },
] as const;

const DISPOSITION_OPTIONS = [
  { value: 1, label: "Baixa" },
  { value: 2, label: "Cansado" },
  { value: 3, label: "Normal" },
  { value: 4, label: "Bem" },
  { value: 5, label: "Voando" },
] as const;

const RECOVERY_FEEL_OPTIONS = [
  { value: 1, label: "Pesado" },
  { value: 2, label: "Cansado" },
  { value: 3, label: "Ok" },
  { value: 4, label: "Leve" },
  { value: 5, label: "Solto" },
] as const;

export function RegisterTrainingSheet({
  hideTriggerOnMobile = false,
}: {
  hideTriggerOnMobile?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"log" | "live">("log");
  const [isPending, startTransition] = useTransition();

  const [categoryCode, setCategoryCode] = useState<TrainingCategoryCode>("cardio_endurance");
  const [modalityCode, setModalityCode] = useState("running");
  const [title, setTitle] = useState("Corrida");
  const [durationMinutes, setDurationMinutes] = useState(40);
  const [localDate, setLocalDate] = useState(() => getLocalTodayDateStr());
  const [rpe, setRpe] = useState(6);

  // Campos específicos por categoria
  const [distanceKm, setDistanceKm] = useState("");
  const [elevationM, setElevationM] = useState("");
  const [setsOrMatches, setSetsOrMatches] = useState("");
  const [courtIntensity, setCourtIntensity] = useState<CourtIntensityCode>("ritmo_jogo");
  const [muscleFocus, setMuscleFocus] = useState<MuscleFocusCode>("inferior_salto");
  const [setsCount, setSetsCount] = useState("");
  const [reliefFeel, setReliefFeel] = useState(4);

  // Saúde & Disposição (bodyRecoveryFeel e notas são estritamente privados)
  const [dispositionPre, setDispositionPre] = useState(3);
  const [bodyRecoveryFeel, setBodyRecoveryFeel] = useState(4);
  const [privateNotes, setPrivateNotes] = useState("");
  const [shareToFeed, setShareToFeed] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const handleOpen = () => {
      setFeedback(null);
      setOpen(true);
    };
    window.addEventListener("selye:open-quick-activity", handleOpen);
    return () => window.removeEventListener("selye:open-quick-activity", handleOpen);
  }, []);

  const category = getTrainingCategory(categoryCode);
  const parsedDistance = distanceKm ? Number(distanceKm.replace(",", ".")) : null;
  const parsedElevation = elevationM ? Number(elevationM.replace(",", ".")) : null;
  const parsedMatches = setsOrMatches ? Number(setsOrMatches) : null;
  const parsedSets = setsCount ? Number(setsCount) : null;

  const pacePreview =
    categoryCode === "cardio_endurance"
      ? formatCardioPaceOrSpeed(modalityCode, durationMinutes, parsedDistance)
      : null;

  const loadPreview = calculateUnifiedSessionLoad({
    durationMinutes: Number(durationMinutes) || 0,
    rpe,
    modalityCode,
    distanceKm: parsedDistance && parsedDistance > 0 ? parsedDistance : null,
  });

  const handleSelectCategory = (code: TrainingCategoryCode) => {
    const nextCat = getTrainingCategory(code);
    setCategoryCode(code);
    setModalityCode(nextCat.defaultModalityCode);
    setTitle(nextCat.modalities[0]?.labelPt ?? nextCat.labelPt);
    setDurationMinutes(nextCat.defaultDurationMin);
    setFeedback(null);
  };

  const handleSelectModality = (code: string, label: string) => {
    setModalityCode(code);
    setTitle(label);
    setFeedback(null);
  };

  const resetOptional = () => {
    setDistanceKm("");
    setElevationM("");
    setSetsOrMatches("");
    setSetsCount("");
    setPrivateNotes("");
    setShareToFeed(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      if (mode === "live") {
        await startCategorizedLiveTrainingAction({
          categoryCode,
          modalityCode,
          title,
          dispositionPre,
        });
        setOpen(false);
        setFeedback(null);
        router.push("/");
        router.refresh();
        return;
      }

      const res = await registerCategorizedTrainingAction({
        categoryCode,
        modalityCode,
        title,
        durationMinutes,
        rpe,
        localDate,
        distanceKm: categoryCode === "cardio_endurance" && parsedDistance ? parsedDistance : null,
        elevationM: categoryCode === "cardio_endurance" && parsedElevation ? parsedElevation : null,
        setsOrMatches:
          (categoryCode === "areia_quadra" || categoryCode === "coletivos_lutas") && parsedMatches
            ? parsedMatches
            : null,
        courtIntensity:
          categoryCode === "areia_quadra" || categoryCode === "coletivos_lutas"
            ? courtIntensity
            : null,
        muscleFocus: categoryCode === "forca_potencia" ? muscleFocus : null,
        setsCount: categoryCode === "forca_potencia" && parsedSets ? parsedSets : null,
        reliefFeel: categoryCode === "mobilidade_recuperacao" ? reliefFeel : null,
        dispositionPre,
        bodyRecoveryFeel,
        privateNotes: privateNotes.trim() || null,
        shareToFeed,
      });

      if (res.ok) {
        resetOptional();
        setOpen(false);
        router.refresh();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Registrar treino"
        className={`${
          hideTriggerOnMobile ? "hidden sm:inline-flex" : "inline-flex"
        } h-9 px-3 rounded-lg border border-line bg-surface text-foreground hover:bg-foreground/5 hover:border-lima text-xs font-semibold transition-colors shrink-0 items-center gap-1.5 cursor-pointer`}
      >
        <Plus size={14} className="text-accent-text" />
        <span>Registrar treino</span>
      </button>

      <ModalPortal
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel="Registrar treino"
        maxWidthClass="sm:max-w-lg"
      >
        <form
          onSubmit={handleSubmit}
          className="w-full max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-line bg-surface text-foreground shadow-[var(--shadow-lg)] p-4 sm:p-5 flex flex-col gap-4"
        >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-lima text-grafite flex items-center justify-center">
                    <Activity size={16} />
                  </span>
                  <div>
                    <h2 className="text-base font-bold leading-tight">Registrar treino</h2>
                    <p className="text-[11px] text-muted">
                      Categoria específica + saúde e disposição
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar"
                  className="w-8 h-8 rounded-full border border-line inline-flex items-center justify-center text-muted hover:text-foreground cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Modo: concluído vs ao vivo */}
              <div className="grid grid-cols-2 p-1 rounded-full border border-line bg-background gap-1">
                <button
                  type="button"
                  onClick={() => setMode("log")}
                  className={`h-9 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    mode === "log" ? "bg-lima text-grafite" : "text-muted hover:text-foreground"
                  }`}
                >
                  Registrar concluído
                </button>
                <button
                  type="button"
                  onClick={() => setMode("live")}
                  className={`h-9 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    mode === "live" ? "bg-lima text-grafite" : "text-muted hover:text-foreground"
                  }`}
                >
                  Iniciar ao vivo
                </button>
              </div>

              {/* 5 categorias */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  Categoria
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {TRAINING_CATEGORIES.map((cat) => (
                    <button
                      key={cat.code}
                      type="button"
                      onClick={() => handleSelectCategory(cat.code)}
                      className={`h-10 px-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors truncate ${
                        categoryCode === cat.code
                          ? "bg-foreground text-background border-foreground"
                          : "bg-background border-line text-muted hover:text-foreground"
                      }`}
                    >
                      {cat.shortLabelPt}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted">{category.subtitlePt}</p>
              </div>

              {/* Modalidades da categoria */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {category.modalities.map((m) => (
                  <button
                    key={m.modalityCode}
                    type="button"
                    onClick={() => handleSelectModality(m.modalityCode, m.labelPt)}
                    className={`h-8 px-3 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                      modalityCode === m.modalityCode
                        ? "border-lima bg-lima text-grafite"
                        : "border-line bg-background text-foreground hover:border-lima"
                    }`}
                  >
                    {m.labelPt}
                  </button>
                ))}
              </div>

              {/* Título + Duração + Data */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="sm:col-span-3 flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-muted">Título</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Corrida na orla"
                    className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-sm text-foreground"
                  />
                </label>

                {mode === "log" && (
                  <>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-muted">Duração (min)</span>
                      <input
                        type="number"
                        min={5}
                        max={600}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value) || 0)}
                        className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-sm text-foreground t-data"
                      />
                    </label>
                    <label className="sm:col-span-2 flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-muted">Data</span>
                      <input
                        type="date"
                        value={localDate}
                        onChange={(e) => setLocalDate(e.target.value)}
                        className="h-10 px-3 rounded-xl border border-line bg-background text-base sm:text-sm text-foreground t-data"
                      />
                    </label>
                  </>
                )}
              </div>

              {/* Campos específicos da categoria escolhida */}
              {mode === "log" && categoryCode === "cardio_endurance" && (
                <div className="rounded-2xl border border-line bg-background p-3 flex flex-col gap-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-muted">Distância (km)</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={distanceKm}
                        onChange={(e) => setDistanceKm(e.target.value)}
                        placeholder="Ex.: 6.5"
                        className="h-9 px-3 rounded-lg border border-line bg-surface text-base sm:text-xs text-foreground t-data"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-muted">Altimetria (m opc.)</span>
                      <input
                        type="number"
                        value={elevationM}
                        onChange={(e) => setElevationM(e.target.value)}
                        placeholder="Ex.: 90"
                        className="h-9 px-3 rounded-lg border border-line bg-surface text-base sm:text-xs text-foreground t-data"
                      />
                    </label>
                  </div>
                  {pacePreview && (
                    <p className="text-xs font-bold text-accent-text t-data">
                      Ritmo calculado: {pacePreview}
                    </p>
                  )}
                </div>
              )}

              {mode === "log" && categoryCode === "forca_potencia" && (
                <div className="rounded-2xl border border-line bg-background p-3 flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(Object.keys(MUSCLE_FOCUS_LABELS) as MuscleFocusCode[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setMuscleFocus(f)}
                        className={`h-8 px-2.5 rounded-full border text-[11px] font-semibold cursor-pointer ${
                          muscleFocus === f
                            ? "border-lima bg-lima/20 text-foreground"
                            : "border-line bg-surface text-muted"
                        }`}
                      >
                        {MUSCLE_FOCUS_LABELS[f]}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span>Total de séries (opcional)</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={setsCount}
                      onChange={(e) => setSetsCount(e.target.value)}
                      placeholder="Ex.: 16"
                      className="w-24 h-8 px-2.5 rounded-lg border border-line bg-surface text-base sm:text-xs text-foreground t-data"
                    />
                  </label>
                </div>
              )}

              {mode === "log" && (categoryCode === "areia_quadra" || categoryCode === "coletivos_lutas") && (
                <div className="rounded-2xl border border-line bg-background p-3 flex flex-col gap-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(COURT_INTENSITY_LABELS) as CourtIntensityCode[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCourtIntensity(lvl)}
                        className={`h-8 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          courtIntensity === lvl
                            ? "border-lima bg-lima/20 text-foreground"
                            : "border-line bg-surface text-muted"
                        }`}
                      >
                        {COURT_INTENSITY_LABELS[lvl]}
                      </button>
                    ))}
                  </div>
                  {categoryCode === "areia_quadra" && (
                    <label className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span>Sets / jogos (opcional)</span>
                      <input
                        type="number"
                        min={1}
                        max={40}
                        value={setsOrMatches}
                        onChange={(e) => setSetsOrMatches(e.target.value)}
                        placeholder="Ex.: 4"
                        className="w-24 h-8 px-2.5 rounded-lg border border-line bg-surface text-base sm:text-xs text-foreground t-data"
                      />
                    </label>
                  )}
                </div>
              )}

              {mode === "log" && categoryCode === "mobilidade_recuperacao" && (
                <div className="rounded-2xl border border-line bg-background p-3 flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-muted">
                    Alívio e frescor após a sessão (1–5)
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReliefFeel(n)}
                        className={`h-9 rounded-lg border text-xs font-bold t-data cursor-pointer ${
                          reliefFeel === n
                            ? "border-lima bg-lima text-grafite"
                            : "border-line bg-surface text-muted"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bloco Saúde & Disposição (privado) */}
              <div className="rounded-2xl border border-lima/35 bg-lima/[0.05] p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-accent-text">
                    Saúde & Disposição
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                    <Lock size={10} />
                    <span>Privado</span>
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-muted">Como estava sua disposição antes?</span>
                  <div className="grid grid-cols-5 gap-1">
                    {DISPOSITION_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDispositionPre(opt.value)}
                        className={`h-8 rounded-lg border text-[10px] font-bold cursor-pointer ${
                          dispositionPre === opt.value
                            ? "bg-foreground text-background border-foreground"
                            : "bg-surface border-line text-muted"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {mode === "log" && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[11px] text-muted">
                        <span>Esforço percebido (RPE)</span>
                        <span className="t-data font-bold text-foreground">
                          Carga est.: {loadPreview} UA
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {EFFORT_LEVELS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setRpe(opt.value)}
                            className={`h-8 rounded-lg border text-[10px] font-bold cursor-pointer ${
                              rpe === opt.value
                                ? "bg-lima text-grafite border-lima"
                                : "bg-surface border-line text-muted"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] text-muted">Como seu corpo terminou?</span>
                      <div className="grid grid-cols-5 gap-1">
                        {RECOVERY_FEEL_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setBodyRecoveryFeel(opt.value)}
                            className={`h-8 rounded-lg border text-[10px] font-bold cursor-pointer ${
                              bodyRecoveryFeel === opt.value
                                ? "bg-foreground text-background border-foreground"
                                : "bg-surface border-line text-muted"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={privateNotes}
                      onChange={(e) => setPrivateNotes(e.target.value)}
                      placeholder="Nota privada (opcional — só você vê)"
                      className="h-9 px-3 rounded-xl border border-line bg-surface text-base sm:text-xs text-foreground"
                    />
                  </>
                )}
              </div>

              {mode === "log" && (
                <label className="flex items-center justify-between gap-2 px-1 cursor-pointer">
                  <span className="text-xs font-semibold text-foreground">
                    Compartilhar no Feed Eu (sem dados corporais privados)
                  </span>
                  <input
                    type="checkbox"
                    checked={shareToFeed}
                    onChange={(e) => setShareToFeed(e.target.checked)}
                    className="w-4 h-4 accent-[#c7e35b]"
                  />
                </label>
              )}

              {feedback && <p className="text-xs text-accent-text font-semibold">{feedback}</p>}

              <button
                type="submit"
                disabled={isPending}
                className="btn btn-primary h-12 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 w-full"
              >
                {mode === "live" ? <Play size={15} /> : <Check size={15} />}
                <span>
                  {isPending
                    ? "Salvando..."
                    : mode === "live"
                      ? "Iniciar treino ao vivo"
                      : "Salvar treino"}
                </span>
              </button>
            </form>
      </ModalPortal>
    </>
  );
}
