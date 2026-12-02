"use client";

import { useState, useRef } from "react";
import { ModalPortal } from "@/components/ui/modal-portal";
import {
  Camera,
  Download,
  Share2,
  ImagePlus,
  ZoomIn,
  RotateCcw,
  X,
  Check,
  Sparkles,
  Pencil,
} from "lucide-react";

/** Geometria oficial do wordmark SELYE (apenas o nome, sem o símbolo em S). */
const SELYE_WORD_PATHS = [
  "M49 10 C42 4 31 3 21 5 C8 8 3 16 7 26 C10 33 21 36 33 40 C46 44 50 53 45 61 C40 69 25 71 12 67 C8 66 5 64 2 62",
  "M105 7 H73 V66 H106 M73 36 H99",
  "M133 7 V66 H169",
  "M194 7 L216 35 L239 7 M216 35 V66",
  "M296 7 H264 V66 H297 M264 36 H290",
];

const MODALITY_LABELS_UPPER: Record<string, string> = {
  strength: "MUSCULAÇÃO",
  beach_volleyball: "VÔLEI DE PRAIA",
  footvolley: "FUTEVÔLEI",
  beach_tennis: "BEACH TENNIS",
  running: "CORRIDA",
  cycling: "CICLISMO",
  swimming: "NATAÇÃO",
  functional: "FUNCIONAL",
  cross_training: "CROSS TRAINING",
  calisthenics: "CALISTENIA",
  futsal: "FUTSAL",
  football: "FUTEBOL",
  martial_arts: "LUTAS",
  combat: "LUTAS",
  mobility: "MOBILIDADE",
  walking: "CAMINHADA",
};

function getModalityVectorPaths(modalityCode?: string | null): string[] {
  const code = (modalityCode || "strength").toLowerCase();
  if (
    code.includes("volley") ||
    code.includes("foot") ||
    code.includes("fut") ||
    code.includes("beach")
  ) {
    return [
      "M16 3 A11 11 0 1 0 16 25 A11 11 0 1 0 16 3 Z",
      "M7 9 Q16 14 25 9",
      "M7 19 Q16 14 25 19",
      "M16 3 V25",
    ];
  }
  if (code.includes("run") || code.includes("walk")) {
    return ["M18 3 L8 15 H16 L14 25 L24 13 H16 Z"];
  }
  if (code.includes("cycl")) {
    return [
      "M8 19 A5 5 0 1 0 8 20 Z",
      "M24 19 A5 5 0 1 0 24 20 Z",
      "M8 19 L14 10 H21 L16 19 H8",
      "M21 10 L24 19",
    ];
  }
  if (code.includes("swim")) {
    return [
      "M4 11 Q9 7 14 11 T24 11 T29 11",
      "M4 18 Q9 14 14 18 T24 18 T29 18",
    ];
  }
  return ["M4 9 v10", "M9 5 v18", "M9 14 h14", "M23 5 v18", "M28 9 v10"];
}

function formatCompletionDateTimePt(isoOrDate?: string | Date | null): string {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  const months = [
    "JAN",
    "FEV",
    "MAR",
    "ABR",
    "MAI",
    "JUN",
    "JUL",
    "AGO",
    "SET",
    "OUT",
    "NOV",
    "DEZ",
  ];
  const day = String(d.getDate()).padStart(2, "0");
  const month = months[d.getMonth()] || "NOV";
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${month} · ${hours}:${mins}`;
}

export interface PostWorkoutPhotoModalProps {
  open: boolean;
  onClose: () => void;
  workoutTitle: string;
  modalityCode?: string | null;
  durationMinutes: number;
  activeDaysInYear: number;
  finishedAt?: string | Date | null;
}

/**
 * Fluxo Pós-Treino 1-Toque (Zero Scroll):
 * - Já nasce pronto para compartilhar como Pôster Selye escuro de alta presença (mesmo sem foto).
 * - Câmera/Galeria ficam acessíveis em 1 toque diretamente sobre o preview.
 * - Edição de título sob demanda (ícone lápis) sem formulários longos.
 */
export function PostWorkoutPhotoModal({
  open,
  onClose,
  workoutTitle,
  modalityCode = "strength",
  durationMinutes,
  activeDaysInYear,
  finishedAt,
}: PostWorkoutPhotoModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [isExporting, setIsExporting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const resolvedTitle = (
    customTitle !== null ? customTitle : workoutTitle || "Treino Concluído"
  ).slice(0, 36);
  const safeDuration = Math.max(1, Math.round(durationMinutes || 45));
  const safeActiveDays = Math.max(1, Math.round(activeDaysInYear || 1));
  const modalityLabel =
    MODALITY_LABELS_UPPER[modalityCode || "strength"] ||
    (modalityCode || "TREINO").toUpperCase();
  const dateTimeStr = formatCompletionDateTimePt(finishedAt);
  const modalityPaths = getModalityVectorPaths(modalityCode);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!photoDataUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  const renderHighResCanvas = async (): Promise<HTMLCanvasElement> => {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D indisponível");

    // 1. Fundo arquitetônico ou Foto do Atleta
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#1C2420");
    bgGrad.addColorStop(0.5, "#111714");
    bgGrad.addColorStop(1, "#070A09");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (photoDataUrl) {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = "anonymous";
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = photoDataUrl;
      });

      const imgRatio = img.width / img.height;
      const canvasRatio = W / H;
      let drawW = W;
      let drawH = H;
      if (imgRatio > canvasRatio) {
        drawH = H;
        drawW = H * imgRatio;
      } else {
        drawW = W;
        drawH = W / imgRatio;
      }

      drawW *= zoom;
      drawH *= zoom;

      const scaleFactor = W / 240;
      const drawX = (W - drawW) / 2 + offset.x * scaleFactor;
      const drawY = (H - drawH) / 2 + offset.y * scaleFactor;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } else {
      // Pôster Editorial Selye pronto para postar mesmo sem foto
      const topGlow = ctx.createRadialGradient(880, 320, 30, 880, 320, 680);
      topGlow.addColorStop(0, "rgba(199, 240, 0, 0.1)");
      topGlow.addColorStop(0.55, "rgba(61, 89, 75, 0.08)");
      topGlow.addColorStop(1, "rgba(7, 10, 9, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.strokeStyle = "rgba(113, 135, 122, 0.11)";
      ctx.lineWidth = 54;
      ctx.lineCap = "round";
      ctx.stroke(
        new Path2D(
          "M 1110 520 C 940 430, 740 485, 725 645 C 710 795, 865 870, 955 925"
        )
      );
      ctx.stroke(
        new Path2D(
          "M 1015 975 C 1095 1050, 1090 1215, 955 1310 C 835 1395, 675 1385, 575 1305"
        )
      );
      ctx.fillStyle = "#C7F000";
      ctx.beginPath();
      ctx.arc(985, 950, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Vinheta Inferior Suave
    const vig = ctx.createLinearGradient(0, 1460, 0, H);
    vig.addColorStop(0, "rgba(7, 10, 9, 0)");
    vig.addColorStop(0.35, "rgba(7, 10, 9, 0.52)");
    vig.addColorStop(1, "rgba(7, 10, 9, 0.92)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 1460, W, 460);

    // 3. Bloco Minimalista Inferior Esquerdo (Moldura Aprovada)
    const baseX = 64;
    const blockTopY = 1756;

    ctx.save();
    ctx.translate(baseX, blockTopY);
    ctx.scale(0.24, 0.24);
    ctx.strokeStyle = "rgba(244, 243, 239, 0.92)";
    ctx.lineWidth = 6.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const d of SELYE_WORD_PATHS) {
      ctx.stroke(new Path2D(d));
    }
    ctx.restore();

    ctx.save();
    ctx.translate(baseX, blockTopY + 31);
    ctx.scale(0.6, 0.6);
    ctx.strokeStyle = "#C7F000";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const d of modalityPaths) {
      ctx.stroke(new Path2D(d));
    }
    ctx.restore();

    ctx.save();
    ctx.font =
      "700 13.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textBaseline = "alphabetic";
    const modY = blockTopY + 44;
    ctx.fillStyle = "#F4F3EF";
    ctx.fillText(modalityLabel, baseX + 26, modY);
    const modWidth = ctx.measureText(modalityLabel).width;
    ctx.fillStyle = "#9CA39E";
    ctx.fillText(
      ` · TREINO CONCLUÍDO · ${dateTimeStr}`,
      baseX + 26 + modWidth,
      modY
    );
    ctx.restore();

    ctx.save();
    ctx.font =
      "800 40px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillStyle = "#F4F3EF";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(resolvedTitle, baseX, blockTopY + 86);
    ctx.restore();

    const metricsBaseY = 1910;
    ctx.save();
    ctx.font =
      "900 56px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "#F4F3EF";
    ctx.textBaseline = "alphabetic";
    const durStr = String(safeDuration);
    ctx.fillText(durStr, baseX, metricsBaseY);
    const durW = ctx.measureText(durStr).width;

    ctx.font =
      "800 22px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "#C7F000";
    ctx.fillText("min", baseX + durW + 6, metricsBaseY);
    const minW = ctx.measureText("min").width;

    const dividerX = baseX + durW + 6 + minW + 24;
    ctx.strokeStyle = "rgba(244, 243, 239, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dividerX, metricsBaseY - 40);
    ctx.lineTo(dividerX, metricsBaseY - 2);
    ctx.stroke();

    const daysX = dividerX + 24;
    ctx.font =
      "900 56px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "#F4F3EF";
    const daysStr = String(safeActiveDays);
    ctx.fillText(daysStr, daysX, metricsBaseY);
    const daysW = ctx.measureText(daysStr).width;

    const stackX = daysX + daysW + 10;
    ctx.fillStyle = "#C7F000";
    ctx.beginPath();
    ctx.arc(stackX + 5, metricsBaseY - 27, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font =
      "800 13.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "#C7F000";
    ctx.fillText("DIAS", stackX + 14, metricsBaseY - 22);

    ctx.font =
      "700 13.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "rgba(244, 243, 239, 0.88)";
    ctx.fillText("ATIVOS", stackX + 1, metricsBaseY - 4);
    ctx.restore();

    return canvas;
  };

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      const canvas = await renderHighResCanvas();
      const dataUrl = canvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.download = `selye-treino-${new Date().toISOString().split("T")[0]}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setFeedbackMsg("Imagem HD salva!");
      setTimeout(() => setFeedbackMsg(null), 2800);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareInstagram = async () => {
    setIsExporting(true);
    try {
      const canvas = await renderHighResCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png", 1.0)
      );
      if (!blob) return;

      const file = new File([blob], "selye-pos-treino.png", {
        type: "image/png",
      });

      if (
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: resolvedTitle,
        });
        setFeedbackMsg("Compartilhado!");
      } else {
        await handleDownload();
      }
    } catch {
      // Cancelado pelo usuário
    } finally {
      setIsExporting(false);
    }
  };

  const durDigits = String(safeDuration).length;
  const svgDividerX = durDigits === 1 ? 118 : durDigits === 2 ? 158 : 194;
  const svgDaysX = svgDividerX + 24;
  const daysDigits = String(safeActiveDays).length;
  const svgStackOffset = daysDigits === 1 ? 44 : daysDigits === 2 ? 78 : 110;

  return (
    <ModalPortal
      open={open}
      onClose={onClose}
      ariaLabel="Compartilhar Treino Concluído"
      maxWidthClass="sm:max-w-md"
    >
      <div className="w-full bg-surface border border-line rounded-2xl shadow-2xl p-4 flex flex-col gap-3">
        {/* Cabeçalho enxuto */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-lima/15 text-accent-text text-[10px] font-mono font-bold uppercase tracking-wider shrink-0">
              <Sparkles size={11} />
              <span>Stories 9:16</span>
            </span>
            <h2 className="text-sm font-bold text-foreground truncate">
              Treino Concluído
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setEditingTitle((v) => !v)}
              title="Editar título na moldura"
              aria-label="Editar título na moldura"
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                editingTitle
                  ? "bg-lima/20 text-accent-text"
                  : "text-muted hover:text-foreground hover:bg-foreground/5"
              }`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-foreground hover:bg-foreground/5 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Edição rápida sob demanda (oculta por padrão -> zero scroll) */}
        {editingTitle && (
          <input
            type="text"
            value={customTitle ?? workoutTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            maxLength={36}
            placeholder="Título exibido na moldura"
            autoFocus
            className="input h-9 text-xs"
          />
        )}

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Preview 9:16 compacto + Ações de foto em 1 toque sobrepostas */}
        <div className="flex flex-col items-center gap-2.5">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-[212px] sm:w-[236px] aspect-[9/16] rounded-2xl overflow-hidden border border-line bg-[#0E1412] shadow-xl select-none touch-none ${
              photoDataUrl ? "cursor-grab active:cursor-grabbing" : ""
            }`}
          >
            {photoDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoDataUrl}
                alt="Foto pós-treino"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                  transformOrigin: "center center",
                }}
              />
            )}

            {/* Overlay vetorial idêntico ao Canvas HD */}
            <svg
              viewBox="0 0 1080 1920"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                <linearGradient id="selyeStoryBg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1C2420" />
                  <stop offset="50%" stopColor="#111714" />
                  <stop offset="100%" stopColor="#070A09" />
                </linearGradient>
                <radialGradient id="selyeStoryGlow" cx="82%" cy="18%" r="60%">
                  <stop offset="0%" stopColor="#C7F000" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#070A09" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="selyeStoryVig" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#070A09" stopOpacity="0" />
                  <stop offset="35%" stopColor="#070A09" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#070A09" stopOpacity="0.92" />
                </linearGradient>
              </defs>

              {!photoDataUrl && (
                <>
                  <rect width="1080" height="1920" fill="url(#selyeStoryBg)" />
                  <rect width="1080" height="1920" fill="url(#selyeStoryGlow)" />
                  <g fill="none" strokeLinecap="round">
                    <path
                      d="M 1110 520 C 940 430, 740 485, 725 645 C 710 795, 865 870, 955 925"
                      stroke="#71877A"
                      strokeOpacity="0.11"
                      strokeWidth="54"
                    />
                    <path
                      d="M 1015 975 C 1095 1050, 1090 1215, 955 1310 C 835 1395, 675 1385, 575 1305"
                      stroke="#71877A"
                      strokeOpacity="0.11"
                      strokeWidth="54"
                    />
                    <circle cx="985" cy="950" r="8" fill="#C7F000" />
                  </g>
                </>
              )}

              <rect
                x="0"
                y="1460"
                width="1080"
                height="460"
                fill="url(#selyeStoryVig)"
              />

              <g transform="translate(64, 1756)">
                <g transform="translate(0, 0)" opacity="0.92">
                  <g
                    fill="none"
                    stroke="#F4F3EF"
                    strokeWidth="6.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    transform="scale(0.24)"
                  >
                    {SELYE_WORD_PATHS.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </g>
                </g>

                <g transform="translate(0, 30)">
                  <g
                    transform="translate(0, 1) scale(0.60)"
                    stroke="#C7F000"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  >
                    {modalityPaths.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </g>
                  <text
                    x="25"
                    y="14"
                    fill="#9CA39E"
                    fontFamily="ui-monospace, monospace"
                    fontSize="13.5"
                    fontWeight="700"
                    letterSpacing="2"
                  >
                    <tspan fill="#F4F3EF">{modalityLabel}</tspan> · TREINO
                    CONCLUÍDO · {dateTimeStr}
                  </text>
                </g>

                <text
                  x="0"
                  y="86"
                  fill="#F4F3EF"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="40"
                  fontWeight="800"
                  letterSpacing="-0.8"
                >
                  {resolvedTitle.slice(0, 34)}
                </text>

                <g transform="translate(0, 154)">
                  <text
                    x="0"
                    y="0"
                    fill="#F4F3EF"
                    fontFamily="ui-monospace, monospace"
                    fontSize="56"
                    fontWeight="900"
                    letterSpacing="-2"
                  >
                    {safeDuration}
                    <tspan
                      fontSize="22"
                      fill="#C7F000"
                      fontWeight="800"
                      dx="6"
                      letterSpacing="0.5"
                    >
                      min
                    </tspan>
                  </text>

                  <line
                    x1={svgDividerX}
                    y1="-40"
                    x2={svgDividerX}
                    y2="-2"
                    stroke="#F4F3EF"
                    strokeOpacity="0.22"
                    strokeWidth="1.5"
                  />

                  <g transform={`translate(${svgDaysX}, 0)`}>
                    <text
                      x="0"
                      y="0"
                      fill="#F4F3EF"
                      fontFamily="ui-monospace, monospace"
                      fontSize="56"
                      fontWeight="900"
                      letterSpacing="-2"
                    >
                      {safeActiveDays}
                    </text>
                    <g transform={`translate(${svgStackOffset}, 0)`}>
                      <circle cx="5" cy="-27" r="3.5" fill="#C7F000" />
                      <text
                        x="15"
                        y="-22"
                        fill="#C7F000"
                        fontFamily="ui-monospace, monospace"
                        fontSize="13.5"
                        fontWeight="800"
                        letterSpacing="2"
                      >
                        DIAS
                      </text>
                      <text
                        x="1"
                        y="-4"
                        fill="#F4F3EF"
                        fontFamily="ui-monospace, monospace"
                        fontSize="13.5"
                        fontWeight="700"
                        letterSpacing="2"
                        opacity="0.88"
                      >
                        ATIVOS
                      </text>
                    </g>
                  </g>
                </g>
              </g>
            </svg>

            {/* Controles 1-toque sobre o topo do preview */}
            <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-7 px-2.5 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md text-white border border-white/15 text-[10px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Camera size={11} className="text-lima" />
                  <span>Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 px-2.5 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md text-white border border-white/15 text-[10px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImagePlus size={11} className="text-lima" />
                  <span>Galeria</span>
                </button>
              </div>

              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl(null);
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  title="Remover foto e voltar ao pôster"
                  aria-label="Remover foto"
                  className="h-7 w-7 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md text-white border border-white/15 flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw size={11} />
                </button>
              )}
            </div>
          </div>

          {photoDataUrl && (
            <div className="flex items-center gap-2 w-full max-w-[236px]">
              <ZoomIn size={12} className="text-muted shrink-0" />
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Zoom da foto"
                className="w-full accent-lima cursor-pointer"
              />
              <span className="text-[10px] font-mono text-muted w-8 text-right">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          )}
        </div>

        {feedbackMsg && (
          <div
            role="status"
            className="rounded-lg border border-lima/45 bg-lima/12 px-3 py-1.5 text-xs font-medium text-foreground flex items-center justify-center gap-1.5"
          >
            <Check size={13} className="text-accent-text shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Rodapé fixo: Compartilhar em 1 toque ou Baixar PNG */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownload}
            className="btn btn-ghost h-10 text-xs font-mono font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Download size={14} />
            <span>{isExporting ? "Gerando..." : "Baixar HD"}</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleShareInstagram}
            className="btn btn-primary h-10 text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Share2 size={14} />
            <span>{isExporting ? "Preparando..." : "Stories"}</span>
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}
