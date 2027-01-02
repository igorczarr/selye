import { Suspense } from "react";
import { Navbar } from "@/components/navigation/navbar";
import { AreiaHojeView } from "@/components/areia/areia-hoje-view";
import { getAreiaHomeAndPlanSnapshot } from "@/actions/areia-plan";
import { getDashboardData } from "@/actions/workout";
import { getUserHealthyHabitsSnapshot } from "@/actions/habits";

export const instant = false;

async function HojeLoader() {
  const [snapshot, dashboard, healthyHabits] = await Promise.all([
    getAreiaHomeAndPlanSnapshot(),
    getDashboardData(),
    getUserHealthyHabitsSnapshot(),
  ]);

  return (
    <AreiaHojeView
      data={snapshot}
      activeSession={dashboard.activeSession}
      activeSessionExercises={dashboard.activeSessionExercises}
      todayCompletedSessions={dashboard.todayCompletedSessions}
      healthyHabits={healthyHabits}
      routines={dashboard.routines.map((r) => ({
        id: r.id,
        title: r.title,
        modalityCode: r.modalityCode,
        templates: r.templates?.map((t) => ({
          dayOfWeek: t.dayOfWeek,
          prescriptions: t.prescriptions.map((p) => ({
            id: p.id,
            exerciseNamePt: p.exerciseNamePt,
            exerciseNameEn: p.exerciseNameEn,
            targetSets: p.targetSets,
            targetReps: p.targetReps,
          })),
        })),
      }))}
    />
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-28">
      <Navbar />
      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <Suspense
          fallback={
            <div className="max-w-3xl mx-auto flex flex-col gap-4" aria-busy="true">
              <div className="skeleton h-12 w-48 rounded-xl" />
              <div className="skeleton h-20 w-full rounded-2xl" />
              <div className="skeleton h-48 w-full rounded-3xl" />
              <div className="skeleton h-40 w-full rounded-2xl" />
            </div>
          }
        >
          <HojeLoader />
        </Suspense>
      </main>
    </div>
  );
}
