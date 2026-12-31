"use client";

import { useSyncExternalStore } from "react";
import type { DailyEditorialResult } from "@/core/editorial/daily-quotes";

interface HomeEditorialHeaderProps {
  userName?: string | null;
  editorial?: DailyEditorialResult;
  activeDaysInYear?: number;
}

const emptySubscribe = () => () => {};

function getClientGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

function getClientDateLabel(): string {
  try {
    const raw = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "short",
    }).format(new Date());
    return raw.charAt(0).toUpperCase() + raw.slice(1).replace(".", "");
  } catch {
    return "";
  }
}

export function HomeEditorialHeader({ userName }: HomeEditorialHeaderProps) {
  const greeting = useSyncExternalStore(
    emptySubscribe,
    getClientGreeting,
    () => "Olá"
  );
  const dateLabel = useSyncExternalStore(
    emptySubscribe,
    getClientDateLabel,
    () => ""
  );

  const firstName = userName?.trim() ? userName.trim().split(" ")[0] : null;

  return (
    <header className="flex flex-col gap-0.5 pt-0.5">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
        {greeting}
        {firstName ? `, ${firstName}` : ""}
      </h1>
      {dateLabel && (
        <p className="text-sm text-muted font-medium">{dateLabel}</p>
      )}
    </header>
  );
}
