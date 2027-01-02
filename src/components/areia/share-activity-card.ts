"use client";

export interface ShareActivityCardInput {
  athleteName: string;
  headline: string;
  activityTitle: string;
  durationMinutes?: number | null;
  badge?: string | null;
  activeDaysInYear?: number | null;
  totalDaysInYear?: number | null;
  photoUrl?: string | null;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateAndShareActivityCard(
  input: ShareActivityCardInput
): Promise<"shared" | "downloaded"> {
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "downloaded";

  // Fundo escuro atlético
  ctx.fillStyle = "#0F1614";
  ctx.fillRect(0, 0, size, size);

  if (input.photoUrl) {
    const img = await loadImage(input.photoUrl);
    if (img) {
      const scale = Math.max(size / img.width, size / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
      const scrim = ctx.createLinearGradient(0, 0, 0, size);
      scrim.addColorStop(0, "rgba(15,22,20,0.65)");
      scrim.addColorStop(0.5, "rgba(15,22,20,0.38)");
      scrim.addColorStop(1, "rgba(15,22,20,0.92)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, size, size);
    }
  } else {
    const glow = ctx.createRadialGradient(860, 220, 40, 860, 220, 520);
    glow.addColorStop(0, "rgba(199,227,91,0.28)");
    glow.addColorStop(1, "rgba(199,227,91,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }

  // Header brand
  ctx.fillStyle = "#C7E35B";
  ctx.font = "800 34px sans-serif";
  ctx.fillText("SELYE · PRONTO PRO GAME", 76, 108);

  if (input.badge) {
    ctx.font = "700 28px sans-serif";
    const textW = ctx.measureText(input.badge.toUpperCase()).width;
    ctx.fillStyle = "rgba(199,227,91,0.2)";
    drawRoundedRect(ctx, 76, 144, textW + 44, 54, 27);
    ctx.fill();
    ctx.fillStyle = "#C7E35B";
    ctx.fillText(input.badge.toUpperCase(), 98, 181);
  }

  // Nome do atleta & manchete
  const firstName = input.athleteName.trim().split(/\s+/)[0] || "Atleta";
  ctx.fillStyle = "#A8B3AD";
  ctx.font = "600 36px sans-serif";
  ctx.fillText(firstName.toUpperCase(), 76, 610);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 66px sans-serif";
  const words = input.activityTitle.split(/\s+/);
  let line = "";
  let y = 696;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > size - 152) {
      ctx.fillText(line, 76, y);
      line = w;
      y += 74;
      if (y > 820) break;
    } else {
      line = test;
    }
  }
  if (line && y <= 840) ctx.fillText(line, 76, y);

  ctx.fillStyle = "#DCE2DA";
  ctx.font = "500 34px sans-serif";
  ctx.fillText(input.headline.slice(0, 56), 76, Math.min(910, y + 66));

  // Rodapé com duração + dias ativos no ano
  const metaParts: string[] = [];
  if (input.durationMinutes && input.durationMinutes > 0) {
    metaParts.push(`${input.durationMinutes} min`);
  }
  if (
    typeof input.activeDaysInYear === "number" &&
    typeof input.totalDaysInYear === "number"
  ) {
    metaParts.push(`${input.activeDaysInYear}/${input.totalDaysInYear} dias ativos`);
  }
  ctx.fillStyle = "#C7E35B";
  ctx.font = "700 32px monospace";
  ctx.fillText(metaParts.join("  ·  ") || "selye.app", 76, 996);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) return "downloaded";

  const file = new File([blob], "selye-atividade.png", { type: "image/png" });
  const shareText = `${input.activityTitle}${metaParts.length ? ` · ${metaParts.join(" · ")}` : ""} — Pronto pro game no Selye!`;

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ title: "Selye · Pronto pro game", text: shareText, files: [file] });
      return "shared";
    } catch {
      return "downloaded";
    }
  }

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "selye-atividade.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(shareText).catch((err) => {
      return err ? undefined : undefined;
    });
  }
  return "downloaded";
}

export async function compressImageToJpegDataUrl(
  file: File,
  maxWidth: number = 960,
  quality: number = 0.72
): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    if (!img) return null;
    const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length > 350_000) {
      return canvas.toDataURL("image/jpeg", 0.55);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
