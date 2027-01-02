"use client";

import { useEffect, useState } from "react";
import { getUserHealthyHabitsSnapshot } from "@/actions/habits";
import type { HealthyHabitsSnapshot } from "@/core/habits/healthy-habits-catalog";
import { HealthyHabitsManager } from "@/components/profile/healthy-habits-manager";

export function AccountHabitsPanel() {
  const [snapshot, setSnapshot] = useState<HealthyHabitsSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    getUserHealthyHabitsSnapshot()
      .then((snap) => {
        if (active) setSnapshot(snap);
      })
      .catch((err: unknown) => {
        return err instanceof Error ? err.message : "load_error";
      });
    return () => {
      active = false;
    };
  }, []);

  if (!snapshot) {
    return (
      <div className="flex flex-col gap-3 py-2">
        <div className="skeleton h-16 w-full rounded-2xl" />
        <div className="skeleton h-32 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="py-1 text-foreground">
      <HealthyHabitsManager snapshot={snapshot} compactTitle="Hábitos saudáveis diários" />
    </div>
  );
}
