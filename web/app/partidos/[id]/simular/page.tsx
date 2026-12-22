import type { Metadata } from "next";
import { MatchHead } from "@/components/match-head";
import { Simulator } from "@/components/simulator";
import { shortName } from "@/lib/kits";
import { requireMatch } from "@/lib/page-match";

export const metadata: Metadata = { title: "Simular partido" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const match = await requireMatch(params);
  return (
    <div className="mx-auto max-w-[980px]">
      <MatchHead match={match} back>
        {match.forecast
          ? <Simulator matrix={match.forecast.score_matrix} home={shortName(match.home.name)} away={shortName(match.away.name)} />
          : <p className="border-t border-line px-5 py-6 text-soft">Este partido todavía no tiene probabilidades.</p>}
      </MatchHead>
    </div>
  );
}
