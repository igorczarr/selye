import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/navigation/navbar";
import { getDashboardData } from "@/actions/workout";
import { getUserHealthyHabitsSnapshot } from "@/actions/habits";
import { WorkoutRunner } from "@/components/workout/workout-runner";
import { HomeEditorialHeader } from "@/components/home/home-editorial-header";
import { DailyDecisionCard } from "@/components/home/daily-decision-card";
import { DailyHabitsWidget } from "@/components/home/daily-habits-widget";

export const instant = false;

async function DashboardContent() {
  const [data, healthyHabitsSnapshot] = await Promise.all([
    getDashboardData(),
    getUserHealthyHabitsSnapshot(),
  ]);
  const { stats, dailyEditorial, performanceSummary } = data;
  const { adaptiveProfile, dailyDecision, todayCheckin } = performanceSummary;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <HomeEditorialHeader
        userName={data.user?.name || data.user?.email}
        editorial={dailyEditorial}
        activeDaysInYear={stats.activeDaysInYear}
      />

      {!stats.onboardingCompleted && (
        <section className="card px-4 py-3 border-lima/45 bg-lima/10 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-foreground truncate">
            Complete seu perfil em 1 min
          </span>
          <Link
            href="/onboarding"
            className="btn btn-primary min-h-10 px-4 rounded-full text-xs font-semibold shrink-0"
          >
            <span>Começar</span>
            <ArrowRight size={14} />
          </Link>
        </section>
      )}

      <div className="stagger-1">
        <DailyDecisionCard
          decision={dailyDecision}
          initialCheckin={todayCheckin}
          adaptiveProfile={adaptiveProfile}
        />
      </div>

      <div className="flex flex-col gap-4 pt-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="t-h2">Treino de hoje</h2>
          <Link
            href="/treinos/novo"
            className="btn btn-ghost h-10 px-3.5 rounded-full text-xs font-semibold"
          >
            + Nova ficha
          </Link>
        </div>

        <WorkoutRunner
          initialSession={data.activeSession}
          sessionExercises={data.activeSessionExercises}
          todayCompletedSessions={data.todayCompletedSessions}
          activeDaysInYear={stats.activeDaysInYear}
          routines={data.routines.map((r) => ({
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

        <DailyHabitsWidget snapshot={healthyHabitsSnapshot} />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-28">
      <Navbar />

      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <Suspense
          fallback={
            <div className="flex flex-col gap-4" aria-busy="true">
              <div className="skeleton h-14 w-48 rounded-xl" />
              <div className="skeleton h-32 w-full rounded-2xl" />
              <div className="skeleton h-40 w-full rounded-2xl" />
              <div className="skeleton h-36 w-full rounded-2xl" />
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}
