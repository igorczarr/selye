import { Suspense } from "react";
import { connection } from "next/server";
import { Navbar } from "@/components/navigation/navbar";
import { AccountSettingsPanel } from "@/components/areia/account-settings-panel";

export const instant = false;

async function AjustesLoader() {
  await connection();
  return <AccountSettingsPanel />;
}

export default function AjustesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-28">
      <Navbar />
      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <div className="max-w-2xl mx-auto">
          <Suspense fallback={<div className="skeleton h-64 w-full rounded-2xl" />}>
            <AjustesLoader />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
