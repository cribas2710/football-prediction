import Link from "next/link";
import { shortName } from "@/lib/kits";
import type { Match } from "@/lib/types";
import { Kickoff } from "./clock";
import { Kit } from "./kit";

export function MatchHead({ match, children, back }: { match: Match; children?: React.ReactNode; back?: boolean }) {
  const team = (t: Match["home"], right = false) => (
    <Link href={`/equipos/${t.id}`} className={`flex min-w-0 flex-col items-center gap-2 hover:text-home sm:gap-4 ${right ? "sm:flex-row-reverse" : "sm:flex-row"}`}>
      <Kit team={t.name} size={56} />
      <span className="max-w-full truncate text-base font-bold [font-stretch:112%] sm:text-3xl">{shortName(t.name)}</span>
    </Link>
  );
  return (
    <section className="bg-panel">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-6 sm:px-6">
        <h1 className="sr-only">{match.home.name} contra {match.away.name}</h1>
        <div className="flex min-w-0 justify-center sm:justify-start">{team(match.home)}</div>
        <div className="text-center">
          {match.status === "finished" && <p className="figures text-5xl">{match.home_goals}-{match.away_goals}</p>}
          <p className="text-sm text-soft"><Kickoff iso={match.kickoff_at} precise={match.kickoff_precision === "time"} /></p>
          {back && <Link href={`/partidos/${match.id}`} className="mt-1 inline-block text-sm text-home hover:underline">Volver al partido</Link>}
        </div>
        <div className="flex min-w-0 justify-center sm:justify-end">{team(match.away, true)}</div>
      </div>
      {children}
    </section>
  );
}
