"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { logFreeActivity, startFreeActivity } from "@/actions/workout";
import {
  calculateUnifiedSessionLoad,
  getModalityProfile,
} from "@/core/performance/training-load";
import type { CoreModalityCode } from "@/core/modalities";
import { ModalPortal } from "@/components/ui/modal-portal";
import { PostWorkoutPhotoModal } from "@/components/workout/post-workout-photo-modal";
import { getLocalTodayDateStr } from "@/lib/date";
import {
  Plus,
  Play,
  Check,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const ACTIVITY_PRESETS = [
  { code: "running", label: "Corrida" },
  { code: "strength", label: "Musculação" },
  { code: "beach_volleyball", label: "Vôlei de Praia" },
  { code: "cycling", label: "Ciclismo" },
  { code: "futsal", label: "Futsal" },
  { code: "football", label: "Futebol" },
  { code: "swimming", label: "Natação" },
  { code: "functional", label: "Funcional" },
  { code: "walking", label: "Caminhada" },
  { code: "martial_arts", label: "Lutas" },
  { code: "calisthenics", label: "Calistenia" },
  { code: "footvolley", label: "Futevôlei" },
  { code: "beach_tennis", label: "Beach Tennis" },
  { code: "other", label: "Outro" },
] as const;

const EFFORT_LEVELS = [
  { value: 3, label: "Leve" },
  { value: 5, label: "Moderado" },
  { value: 7, label: "Forte" },
  { value: 8, label: "Intenso" },
  { value: 10, label: "Máximo" },
] as const;

interface LoggedPostWorkoutInfo {
  title: string;
  modalityCode: string;
  durationMinutes: number;
  finishedAt: string;
}

export function QuickActivityLauncher({
  variant = "primary",
  compact = false,
  hideTriggerOnMobile = false,
}: {
  variant?: "primary" | "secondary";
  compact?: boolean;
  hideTriggerOnMobile?: boolean;
  athleteProfile?: {
    primaryModality: CoreModalityCode;
    complementaryModalities: CoreModalityCode[];
  } | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"log" | "live">("log");
  const [isPending, startTransition] = useTransition();

  const [modalityCode, setModalityCode] = useState<string>("running");
  const [title, setTitle] = useState("Corrida");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [rpe, setRpe] = useState(7);
  const [distanceKm, setDistanceKm] = useState("");
  const [localDate, setLocalDate] = useState(() => getLocalTodayDateStr());
  const [notes, setNotes] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [celebrationSession, setCelebrationSession] =
    useState<LoggedPostWorkoutInfo | null>(null);

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("selye:open-quick-activity", handleOpen);
    return () => {
      window.removeEventListener("selye:open-quick-activity", handleOpen);
    };
  }, []);

  const modProfile = getModalityProfile(modalityCode);
  const previewLoadUa = calculateUnifiedSessionLoad({
    durationMinutes: Number(durationMinutes) || 0,
    rpe,
    modalityCode,
    distanceKm: distanceKm ? Number(distanceKm) : null,
  });

  const selectPreset = (code: string, label: string) => {
    setModalityCode(code);
    setTitle(code === "other" ? "" : label);
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg("Informe o nome da atividade.");
      return;
    }

    setErrorMsg(null);
    const dur = Math.max(5, Number(durationMinutes) || 45);
    startTransition(async () => {
      if (mode === "live") {
        await startFreeActivity({
          title: cleanTitle,
          modalityCode,
          activityClass: "auto",
        });
        setOpen(false);
      } else {
        await logFreeActivity({
          title: cleanTitle,
          modalityCode,
          durationMinutes: dur,
          rpe,
          localDate,
          distanceKm: distanceKm ? Number(distanceKm) : null,
          notes,
          activityClass: "auto",
        });
        setOpen(false);
        setCelebrationSession({
          title: cleanTitle,
          modalityCode,
          durationMinutes: dur,
          finishedAt: new Date().toISOString(),
        });
      }
      setDistanceKm("");
      setNotes("");
      setShowOptional(false);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Registrar atividade física"
        className={`${hideTriggerOnMobile ? "hidden sm:inline-flex" : "inline-flex"} ${
          variant === "primary"
            ? "btn btn-primary h-9 px-2.5 sm:px-3 text-xs shrink-0 items-center gap-1.5"
            : "h-9 px-2.5 sm:px-3 rounded-lg border border-line bg-surface text-foreground hover:bg-foreground/5 text-xs font-mono font-medium transition-colors shrink-0 items-center gap-1.5 cursor-pointer"
        }`}
      >
        <Plus size={14} strokeWidth={2.4} />
        <span className={compact ? "hidden sm:inline" : "inline"}>
          Registrar Atividade
        </span>
      </button>

      <ModalPortal
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel="Registrar atividade física"
        maxWidthClass="sm:max-w-md"
      >
        <form
          onSubmit={handleSubmit}
          className="w-full bg-surface border border-line rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col gap-3.5"
        >
          {/* Cabeçalho enxuto */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">
              Registrar Atividade
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-foreground hover:bg-foreground/5 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Alternador compacto */}
          <div
            role="tablist"
            className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-line bg-background"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "log"}
              onClick={() => setMode("log")}
              className={`h-8 rounded-lg text-xs font-mono font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === "log"
                  ? "bg-foreground text-background"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Check size={12} />
              <span>Já concluí</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "live"}
              onClick={() => setMode("live")}
              className={`h-8 rounded-lg text-xs font-mono font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === "live"
                  ? "bg-lima text-grafite"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Play size={11} fill="currentColor" />
              <span>Iniciar agora</span>
            </button>
          </div>

          {/* Modalidades em linha única deslizável (zero blocos gigantes) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ACTIVITY_PRESETS.map((p) => {
              const selected = modalityCode === p.code;
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => selectPreset(p.code, p.label)}
                  className={`h-8 px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? "bg-lima text-grafite font-semibold"
                      : "bg-foreground/6 text-muted hover:text-foreground"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Nome + Duração na mesma linha */}
          <div className="grid grid-cols-12 gap-2.5">
            <div className={mode === "log" ? "col-span-8" : "col-span-12"}>
              <label
                htmlFor="free-activity-title"
                className="text-[11px] font-mono text-muted block mb-1"
              >
                Atividade
              </label>
              <input
                id="free-activity-title"
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Ex: Corrida 5km, Futsal..."
                className="input h-10 text-sm"
              />
            </div>

            {mode === "log" && (
              <div className="col-span-4">
                <label
                  htmlFor="free-activity-duration"
                  className="text-[11px] font-mono text-muted block mb-1"
                >
                  Minutos
                </label>
                <input
                  id="free-activity-duration"
                  type="number"
                  min={5}
                  max={600}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Number(e.target.value) || 0)
                  }
                  className="input h-10 text-sm t-data text-center"
                />
              </div>
            )}
          </div>

          {errorMsg && <span className="text-xs text-red-500">{errorMsg}</span>}

          {/* Esforço simplificado em 5 faixas claras */}
          {mode === "log" && (
            <>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-mono text-muted">
                    Intensidade
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-accent-text">
                    {modalityCode === "walking" && rpe <= 4
                      ? "+EA Recarga"
                      : `-${previewLoadUa} EA · ${modProfile.labelPt}`}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {EFFORT_LEVELS.map((lvl) => {
                    const active = rpe === lvl.value;
                    return (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => setRpe(lvl.value)}
                        aria-pressed={active}
                        className={`h-9 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-foreground text-background border-foreground font-semibold"
                            : "border-line bg-background text-muted hover:text-foreground"
                        }`}
                      >
                        {lvl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Detalhes opcionais recolhidos por padrão */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowOptional((v) => !v)}
                  className="text-[11px] font-mono text-muted hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Detalhes opcionais (data, distância, notas)</span>
                  {showOptional ? (
                    <ChevronUp size={12} />
                  ) : (
                    <ChevronDown size={12} />
                  )}
                </button>

                {showOptional && (
                  <div className="mt-2 grid grid-cols-2 gap-2 pt-2 border-t border-line">
                    <input
                      type="date"
                      value={localDate}
                      onChange={(e) => setLocalDate(e.target.value)}
                      aria-label="Data da atividade"
                      className="input h-9 text-xs t-data"
                    />
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(e.target.value)}
                      placeholder="Distância (km)"
                      aria-label="Distância em km"
                      className="input h-9 text-xs t-data"
                    />
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Observação rápida..."
                      aria-label="Observações"
                      className="input h-9 text-xs col-span-2"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {/* Ação primária */}
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-primary h-10 w-full text-xs font-mono font-bold mt-1"
          >
            {isPending
              ? "Salvando..."
              : mode === "live"
                ? "Iniciar Cronômetro"
                : "Salvar Atividade"}
          </button>
        </form>
      </ModalPortal>

      {/* Abre celebração Pós-Treino 1-Toque automaticamente ao salvar atividade livre */}
      <PostWorkoutPhotoModal
        open={Boolean(celebrationSession)}
        onClose={() => setCelebrationSession(null)}
        workoutTitle={celebrationSession?.title || "Atividade Concluída"}
        modalityCode={celebrationSession?.modalityCode || "running"}
        durationMinutes={celebrationSession?.durationMinutes || 45}
        activeDaysInYear={1}
        finishedAt={celebrationSession?.finishedAt}
      />
    </>
  );
}
