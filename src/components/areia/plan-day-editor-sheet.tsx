"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateAreiaDayCustomization } from "@/actions/areia-plan";
import type { RoutineQuickOption } from "@/actions/areia-types";
import { MobileBottomSheet } from "@/components/ui/mobile-bottom-sheet";

export function PlanDayEditorSheet({
  open,
  onClose,
  jsDay,
  dayLabel,
  initialIsCt,
  initialIsPhysical,
  initialRoutineId,
  initialCustomLabel,
  routines,
}: {
  open: boolean;
  onClose: () => void;
  jsDay: number;
  dayLabel: string;
  initialIsCt: boolean;
  initialIsPhysical: boolean;
  initialRoutineId: string | null;
  initialCustomLabel: string | null;
  routines: RoutineQuickOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const initialKind =
    initialIsCt && initialIsPhysical
      ? "ct_fisico"
      : initialIsCt
        ? "ct"
        : initialIsPhysical
          ? "fisico"
          : "descanso";
  const [slotKind, setSlotKind] = useState<"ct" | "fisico" | "ct_fisico" | "descanso">(initialKind);
  const [routineId, setRoutineId] = useState<string>(initialRoutineId ?? "");
  const [customLabel, setCustomLabel] = useState<string>(initialCustomLabel ?? "");

  const handleSave = () => {
    startTransition(async () => {
      await updateAreiaDayCustomization({
        jsDay,
        slotKind,
        routineId: routineId || null,
        customLabel: customLabel.trim() || null,
      });
      onClose();
      router.refresh();
    });
  };

  return (
    <MobileBottomSheet
      open={open}
      onClose={onClose}
      title={`Personalizar ${dayLabel}`}
      accent="lima"
    >
      <div className="p-4 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "ct", label: "Quadra / CT" },
              { id: "fisico", label: "Treino físico" },
              { id: "ct_fisico", label: "CT + Físico" },
              { id: "descanso", label: "Recuperar" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSlotKind(opt.id)}
              className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer ${
                slotKind === opt.id
                  ? "bg-lima text-grafite border-lima"
                  : "bg-surface border-line text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {(slotKind === "fisico" || slotKind === "ct_fisico") && (
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted">
              Vincular ficha do Selye (opcional)
            </span>
            <select
              value={routineId}
              onChange={(e) => setRoutineId(e.target.value)}
              className="h-11 px-3 rounded-xl border border-line bg-background text-base text-foreground"
            >
              <option value="">Usar sugestão automática da fase</option>
              {routines.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.exerciseCount} exerc.)
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted">
            Nome personalizado do dia (opcional)
          </span>
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Ex.: Explosão + salto ou Rachão 19h"
            className="h-11 px-3.5 rounded-xl border border-line bg-background text-base text-foreground"
          />
        </label>

        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="btn btn-primary h-12 rounded-full text-sm font-semibold w-full"
        >
          {isPending ? "Salvando..." : "Salvar dia no plano"}
        </button>
      </div>
    </MobileBottomSheet>
  );
}
