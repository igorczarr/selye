import { Suspense } from "react";
import { Navbar } from "@/components/navigation/navbar";
import { AreiaEuView } from "@/components/areia/areia-eu-view";
import { getAreiaEuSnapshot } from "@/actions/areia-eu";
import { getSocialFeedAndRankingSnapshot } from "@/actions/areia-social";
import { getFriendsNetworkSnapshot } from "@/actions/areia-friends";
import { getPartnerDuplaSummaryForUser } from "@/actions/areia-dupla";

export const instant = false;

async function EuLoader({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; novo?: string }>;
}) {
  const resolved = await searchParams;
  const [snapshot, social, network] = await Promise.all([
    getAreiaEuSnapshot(),
    getSocialFeedAndRankingSnapshot(),
    getFriendsNetworkSnapshot(),
  ]);
  const dupla = await getPartnerDuplaSummaryForUser(social.currentUserId);

  const initialMode =
    resolved.aba === "jogos"
      ? "jogos"
      : resolved.aba === "parcerias"
        ? "parcerias"
        : resolved.aba === "perfil"
          ? "perfil"
          : "feed";
  const openComposer = resolved.aba === "publicacoes";
  const openProgressSheet = resolved.aba === "progresso" || resolved.aba === "salto";

  return (
    <AreiaEuView
      data={snapshot}
      social={social}
      network={network}
      dupla={dupla}
      initialMode={initialMode}
      openNewMatch={resolved.novo === "1"}
      openComposer={openComposer}
      openProgressSheet={openProgressSheet}
    />
  );
}

export default function PerfilPage(props: {
  searchParams: Promise<{ aba?: string; novo?: string }>;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-28">
      <Navbar />
      <main className="selye-container pt-[calc(60px+var(--mobile-header-safe-top))] pb-28 pb-safe lg:py-8 flex-1">
        <Suspense
          fallback={
            <div className="max-w-2xl mx-auto flex flex-col gap-4" aria-busy="true">
              <div className="skeleton h-48 w-full rounded-3xl" />
              <div className="skeleton h-12 w-full rounded-full" />
              <div className="skeleton h-40 w-full rounded-3xl" />
            </div>
          }
        >
          <EuLoader searchParams={props.searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
