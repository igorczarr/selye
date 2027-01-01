import { Suspense } from "react";
import { Navbar } from "@/components/navigation/navbar";
import { AreiaPlanoView } from "@/components/areia/areia-plano-view";
import { getAreiaHomeAndPlanSnapshot } from "@/actions/areia-plan";

export const instant = false;

async function PlanoLoader() {
  const snapshot = await getAreiaHomeAndPlanSnapshot();
  return <AreiaPlanoView data={snapshot} />;
}

export default function PlanoPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-28">
      <Navbar />
      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <Suspense
          fallback={
            <div className="max-w-2xl mx-auto flex flex-col gap-4" aria-busy="true">
              <div className="skeleton h-12 w-56 rounded-xl" />
              <div className="skeleton h-28 w-full rounded-3xl" />
              <div className="skeleton h-52 w-full rounded-2xl" />
              <div className="skeleton h-64 w-full rounded-2xl" />
            </div>
          }
        >
          <PlanoLoader />
        </Suspense>
      </main>
    </div>
  );
}
