"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import {
  toggleDailyHabitLog,
  addStarterHealthyHabitsPack,
} from "@/actions/habits";
import type {
  HabitAxisCode,
  HealthyHabitsSnapshot,
} from "@/core/habits/healthy-habits-catalog";
import {
  Check,
  Flame,
  Settings2,
  Droplets,
  Sun,
  Activity,
  Wind,
  Utensils,
  Layers,
} from "lucide-react";

const AXIS_ICON: Record<HabitAxisCode, typeof Droplets> = {
  hydration: Droplets,
  circadian_sleep: Sun,
  movement: Activity,
  mind_recovery: Wind,
  nutrition: Utensils,
  custom: Layers,
};

export function DailyHabitsWidget({
  snapshot,
}: {
  snapshot: HealthyHabitsSnapshot;
}) {
  const router = useRouter();
  const { openUserProfile } = useClerk();
  const [isPending, startTransition] = useTransition();
  const [optimisticMap, setOptimisticMap] = useState<Record<string, boolean>>(
    {}
  );

  const habits = snapshot.habits.map((h) => ({
    ...h,
    completedToday:
      typeof optimisticMap[h.id] === "boolean"
        ? optimisticMap[h.id]
        : h.completedToday,
  }));

  const totalCount = habits.length;
  const completedCount = habits.filter((h) => h.completedToday).length;
  const completionPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;

  const handleToggle = (habitId: string, currentCompleted: boolean) => {
    const next = !currentCompleted;
    setOptimisticMap((prev) => ({ ...prev, [habitId]: next }));
    startTransition(async () => {
      await toggleDailyHabitLog(habitId, snapshot.todayDateStr);
      router.refresh();
    });
  };

  const handleQuickActivateStarter = () => {
    startTransition(async () => {
      await addStarterHealthyHabitsPack();
      router.refresh();
    });
  };

  if (totalCount === 0) {
    return (
      <section
        aria-label="Hábitos"
        className="card p-4 sm:p-5 flex items-center justify-between gap-3"
      >
        <h3 className="text-sm font-bold text-foreground">
          Ative seus hábitos diários
        </h3>
        <button
          type="button"
          disabled={isPending}
          onClick={handleQuickActivateStarter}
          className="btn btn-primary h-11 px-4 rounded-full text-xs font-semibold shrink-0 active:scale-95"
        >
          {isPending ? "Ativando..." : "Ativar 6 hábitos"}
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Hábitos"
      className={`card p-4 sm:p-5 flex flex-col gap-3.5 transition-colors ${
        allDone ? "border-emerald-500/40" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-foreground">Hábitos</h3>
          <span className="t-data px-2 py-0.5 rounded-full bg-foreground/8 text-foreground text-xs font-semibold">
            {completedCount}/{totalCount}
          </span>
          {snapshot.currentStreakDays > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-lima/15 text-accent-text text-xs font-semibold t-data">
              <Flame size={12} />
              <span>{snapshot.currentStreakDays}d</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => openUserProfile()}
          className="h-9 px-2.5 rounded-full text-xs font-semibold text-muted hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Settings2 size={14} />
          <span>Editar</span>
        </button>
      </div>

      <div className="w-full h-1.5 rounded-full bg-foreground/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            allDone ? "bg-emerald-400" : "bg-lima"
          }`}
          style={{
            width: `${Math.max(completionPct > 0 ? 6 : 0, completionPct)}%`,
          }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {habits.map((habit) => {
          const AxisIcon = AXIS_ICON[habit.axis.code] || Layers;
          return (
            <button
              key={habit.id}
              type="button"
              disabled={isPending}
              onClick={() => handleToggle(habit.id, habit.completedToday)}
              aria-pressed={habit.completedToday}
              className={`min-h-[48px] rounded-2xl border px-3.5 py-2.5 text-left flex items-center gap-3 transition-all duration-100 active:scale-[0.98] cursor-pointer ${
                habit.completedToday
                  ? "border-emerald-500/45 bg-emerald-500/[0.08]"
                  : "border-line bg-foreground/[0.02] hover:border-foreground/35"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                  habit.completedToday
                    ? "bg-emerald-400 border-emerald-400 text-grafite"
                    : "border-line bg-surface text-transparent"
                }`}
              >
                <Check size={14} strokeWidth={3} />
              </span>

              <span className="text-sm font-semibold text-foreground truncate flex-1">
                {habit.title}
              </span>

              <AxisIcon size={15} className="text-muted shrink-0" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
