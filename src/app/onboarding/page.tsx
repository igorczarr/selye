import { Suspense } from "react";
import { Navbar } from "@/components/navigation/navbar";
import { AreiaOnboardingWizard } from "@/components/areia/areia-onboarding-wizard";
import { getAreiaHomeAndPlanSnapshot } from "@/actions/areia-plan";

export const instant = false;

async function OnboardingLoader() {
  const snapshot = await getAreiaHomeAndPlanSnapshot();
  return (
    <AreiaOnboardingWizard
      initialSandSport={snapshot.sandSport}
      initialTodayStr={snapshot.todayStr}
    />
  );
}

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-24">
      <Navbar />
      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <Suspense
          fallback={
            <div className="max-w-lg mx-auto flex flex-col gap-4">
              <div className="skeleton h-6 w-28" />
              <div className="skeleton h-80 w-full rounded-3xl" />
            </div>
          }
        >
          <OnboardingLoader />
        </Suspense>
      </main>
    </div>
  );
}
