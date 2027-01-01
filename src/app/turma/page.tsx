import { Suspense } from "react";
import { Navbar } from "@/components/navigation/navbar";
import { AreiaTurmaView } from "@/components/areia/areia-turma-view";
import { getTurmaSnapshot } from "@/actions/areia-turma";

export const instant = false;

async function TurmaLoader({
  searchParams,
}: {
  searchParams: Promise<{ convite?: string }>;
}) {
  const resolved = await searchParams;
  const snapshot = await getTurmaSnapshot();
  return (
    <AreiaTurmaView
      data={snapshot}
      initialInviteCode={resolved.convite?.trim().toUpperCase() || ""}
    />
  );
}

export default function TurmaPage(props: {
  searchParams: Promise<{ convite?: string }>;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-28">
      <Navbar />
      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <Suspense
          fallback={
            <div className="max-w-2xl mx-auto flex flex-col gap-4" aria-busy="true">
              <div className="skeleton h-12 w-44 rounded-xl" />
              <div className="skeleton h-12 w-full rounded-full" />
              <div className="skeleton h-40 w-full rounded-2xl" />
            </div>
          }
        >
          <TurmaLoader searchParams={props.searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
