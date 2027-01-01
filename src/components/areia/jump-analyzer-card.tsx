"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Download,
  Share2,
  Upload,
} from "lucide-react";
import { recordAreiaJump } from "@/actions/areia-eu";
import type { JumpEntryDto } from "@/actions/areia-types";
import {
  evaluateJumpVideoMarkers,
  type JumpEvolutionSummary,
} from "@/core/areia/jump-calculator";
import { SAND_SPORT_LABELS, type SandSportCode } from "@/core/areia/types";

export function JumpAnalyzerCard({
  userName,
  sandSport,
  weeklyStreak,
  daysUntilChampionship,
  jumps,
  summary,
}: {
  userName: string;
  sandSport: SandSportCode;
  weeklyStreak: number;
  daysUntilChampionship: number | null;
  jumps: JumpEntryDto[];
  summary: JumpEvolutionSummary;
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPending, startTransition] = useTransition();

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [takeoffSec, setTakeoffSec] = useState<number | null>(null);
  const [landingSec, setLandingSec] = useState<number | null>(null);
  const [manualCm, setManualCm] = useState("");
  const [surface, setSurface] = useState<"areia" | "quadra">("areia");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const videoResult = useMemo(() => {
    if (takeoffSec === null || landingSec === null) return null;
    return evaluateJumpVideoMarkers(takeoffSec, landingSec);
  }, [takeoffSec, landingSec]);

  const handleVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const nextUrl = URL.createObjectURL(file);
    setVideoUrl(nextUrl);
    setTakeoffSec(null);
    setLandingSec(null);
    setFeedback(null);
  };

  const stepVideo = (deltaSec: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    const max = Number.isFinite(v.duration) ? v.duration : 9999;
    v.currentTime = Math.max(0, Math.min(max, v.currentTime + deltaSec));
  };

  const markTime = (kind: "takeoff" | "landing") => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    if (kind === "takeoff") setTakeoffSec(v.currentTime);
    else setLandingSec(v.currentTime);
  };

  const saveVideoJump = () => {
    if (!videoResult || !videoResult.ok) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await recordAreiaJump({
        heightCm: videoResult.heightCm,
        flightTimeMs: videoResult.flightTimeMs,
        surface,
        sandSport,
      });
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setFeedback(`Salto salvo: ${res.heightCm.toFixed(1)} cm`);
      setTakeoffSec(null);
      setLandingSec(null);
      router.refresh();
    });
  };

  const saveManualJump = () => {
    const parsed = Number(manualCm.replace(",", "."));
    setFeedback(null);
    startTransition(async () => {
      const res = await recordAreiaJump({
        heightCm: parsed,
        surface,
        sandSport,
      });
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setManualCm("");
      setFeedback(`Salto salvo: ${res.heightCm.toFixed(1)} cm`);
      router.refresh();
    });
  };

  const handleShareCard = async (mode: "share" | "download") => {
    const best = summary.bestCm ?? (videoResult?.ok ? videoResult.heightCm : null);
    if (!best) {
      setFeedback("Registre seu primeiro salto para gerar o card.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0F1614";
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.fillStyle = "rgba(199,227,91,0.16)";
    ctx.beginPath();
    ctx.arc(880, 260, 420, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#C7E35B";
    ctx.font = "700 44px sans-serif";
    ctx.fillText("SELYE · VOE NA AREIA", 96, 170);

    ctx.fillStyle = "#A8B3AD";
    ctx.font = "500 38px sans-serif";
    ctx.fillText(SAND_SPORT_LABELS[sandSport].toUpperCase(), 96, 250);

    ctx.fillStyle = "#F5F5F0";
    ctx.font = "800 72px sans-serif";
    ctx.fillText(userName.split(/\s+/)[0] || "Atleta", 96, 620);

    ctx.fillStyle = "#A8B3AD";
    ctx.font = "500 42px sans-serif";
    ctx.fillText("MELHOR SALTO", 96, 810);

    ctx.fillStyle = "#C7E35B";
    ctx.font = "800 220px monospace";
    ctx.fillText(`${best.toFixed(1)}`, 96, 1030);

    ctx.fillStyle = "#F5F5F0";
    ctx.font = "700 64px monospace";
    ctx.fillText("cm", 96, 1110);

    if (summary.deltaCm !== null) {
      const sign = summary.deltaCm >= 0 ? "+" : "";
      ctx.fillStyle = "#F5F5F0";
      ctx.font = "600 46px sans-serif";
      ctx.fillText(`Evolução: ${sign}${summary.deltaCm.toFixed(1)} cm`, 96, 1290);
    }

    ctx.fillStyle = "#A8B3AD";
    ctx.font = "500 40px sans-serif";
    ctx.fillText(`${weeklyStreak} ${weeklyStreak === 1 ? "semana" : "semanas"} seguidas`, 96, 1410);
    if (daysUntilChampionship !== null && daysUntilChampionship >= 0) {
      ctx.fillText(`Faltam ${daysUntilChampionship} dias pro campeonato`, 96, 1480);
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) return;

    const file = new File([blob], "selye-salto.png", { type: "image/png" });
    if (mode === "share" && navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: "Meu salto no Selye",
        files: [file],
      });
      return;
    }

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "selye-salto.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-3xl p-5 bg-noite text-osso border border-white/10 flex items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-lima">
            Melhor salto
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="t-data text-4xl font-bold text-white">
              {summary.bestCm !== null ? summary.bestCm.toFixed(1) : "—"}
            </span>
            <span className="text-sm text-nevoa">cm</span>
          </div>
          {summary.deltaCm !== null && (
            <p className="text-xs text-lima mt-0.5 t-data">
              {summary.deltaCm >= 0 ? "+" : ""}
              {summary.deltaCm.toFixed(1)} cm desde o início
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleShareCard("share")}
            className="h-9 px-3.5 rounded-full bg-lima text-grafite text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 size={13} />
            <span>Card</span>
          </button>
          <button
            type="button"
            onClick={() => handleShareCard("download")}
            className="h-8 px-3 rounded-full border border-white/20 text-xs font-semibold text-osso inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={12} />
            <span>Baixar</span>
          </button>
        </div>
      </section>

      <section className="card p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-1.5">
            <ArrowUpRight size={15} className="text-accent-text" />
            <span>Medir por vídeo (g·t²/8)</span>
          </h3>
          <div className="flex items-center gap-1">
            {(["areia", "quadra"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSurface(s)}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  surface === s ? "bg-lima text-grafite" : "bg-foreground/[0.04] text-muted"
                }`}
              >
                {s === "areia" ? "Areia" : "Quadra"}
              </button>
            ))}
          </div>
        </div>

        <label className="min-h-[48px] rounded-xl border border-dashed border-line bg-foreground/[0.02] px-4 flex items-center justify-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
          <Upload size={15} />
          <span>{videoUrl ? "Trocar vídeo" : "Escolher vídeo em câmera lenta"}</span>
          <input type="file" accept="video/*" onChange={handleVideoPick} className="hidden" />
        </label>

        {videoUrl && (
          <div className="flex flex-col gap-2.5">
            <video
              ref={videoRef}
              src={videoUrl}
              playsInline
              controls
              className="w-full max-h-[280px] rounded-2xl bg-black"
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { d: -0.033, label: "-33ms" },
                { d: -0.01, label: "-10ms" },
                { d: 0.01, label: "+10ms" },
                { d: 0.033, label: "+33ms" },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => stepVideo(s.d)}
                  className="h-9 rounded-lg border border-line bg-surface t-data text-[11px] font-semibold cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => markTime("takeoff")}
                className="h-10 rounded-xl border border-line bg-surface text-xs font-bold cursor-pointer"
              >
                1. Saída {takeoffSec !== null ? `(${takeoffSec.toFixed(2)}s)` : ""}
              </button>
              <button
                type="button"
                onClick={() => markTime("landing")}
                className="h-10 rounded-xl border border-line bg-surface text-xs font-bold cursor-pointer"
              >
                2. Pouso {landingSec !== null ? `(${landingSec.toFixed(2)}s)` : ""}
              </button>
            </div>
            {videoResult && videoResult.ok && (
              <div className="rounded-xl bg-lima/15 border border-lima/50 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="t-data text-sm font-bold text-foreground">
                  {videoResult.heightCm.toFixed(1)} cm ({videoResult.flightTimeMs} ms)
                </span>
                <button
                  type="button"
                  onClick={saveVideoJump}
                  disabled={isPending}
                  className="btn btn-primary h-9 px-3.5 rounded-full text-xs font-bold"
                >
                  Salvar
                </button>
              </div>
            )}
            {videoResult && !videoResult.ok && (
              <p className="text-xs text-red-600 dark:text-red-400">{videoResult.errorPt}</p>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            value={manualCm}
            onChange={(e) => setManualCm(e.target.value)}
            placeholder="Ou digite em cm (ex.: 48.5)"
            className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground t-data flex-1 min-w-0"
          />
          <button
            type="button"
            onClick={saveManualJump}
            disabled={isPending || !manualCm}
            className="btn btn-primary h-11 px-4 rounded-xl text-xs font-bold shrink-0"
          >
            Salvar
          </button>
        </div>

        <p className="text-[11px] text-muted">
          Vídeo processado no seu aparelho. Precisão depende da câmera lenta e do enquadramento dos pés.
        </p>

        {feedback && <p className="text-xs font-semibold text-accent-text">{feedback}</p>}
      </section>

      {jumps.length > 0 && (
        <section className="card p-4 flex flex-col gap-2">
          <span className="text-xs font-bold text-foreground">Histórico</span>
          {jumps.slice(0, 6).map((j) => (
            <div key={j.id} className="flex items-center justify-between text-xs py-1 border-b border-line last:border-b-0">
              <span className="text-muted">
                {new Date(j.measuredAt).toLocaleDateString("pt-BR")} · {j.surface}
              </span>
              <span className="t-data font-bold text-foreground">{j.heightCm.toFixed(1)} cm</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
