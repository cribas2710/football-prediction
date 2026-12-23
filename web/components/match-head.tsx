import Link from "next/link";
import type { ReactNode } from "react";
import { shortName, venueOf } from "@/lib/kits";
import type { Result } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { Kickoff } from "./clock";
import { Kit } from "./kit";
import { Form } from "./ui";

/** Cabecera con los dos equipos. `children` va en el centro. */
export function MatchHead({ match, forms, children, foot }: { match: Match; forms: [Result[], Result[]]; children?: ReactNode; foot?: ReactNode }) {
  const team = (t: Match["home"], form: Result[], right = false) => (
    <Link href={`/equipos/${t.id}`} className={`flex min-w-0 flex-col items-center gap-2 transition-colors hover:text-home sm:gap-5 ${right ? "sm:flex-row-reverse sm:text-right" : "sm:flex-row"}`}>
      <Kit team={t.name} size={64} />
      <span className="flex max-w-full min-w-0 flex-col gap-2 max-sm:items-center">
        <span className="truncate text-base font-bold sm:text-2xl">{shortName(t.name)}</span>
        <span className={`flex max-sm:hidden ${right ? "sm:justify-end" : ""}`}><Form results={form} /></span>
        <span className="flex sm:hidden"><Form results={form} small /></span>
      </span>
    </Link>
  );
  return (
    <section className="card relative overflow-hidden bg-[radial-gradient(60%_100%_at_50%_0%,rgb(79_139_255/0.14),transparent)]">
      <span aria-hidden className="absolute inset-x-1/4 top-0 h-px bg-gradient-to-r from-transparent via-home to-transparent" />
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 py-6 max-sm:gap-1.5 sm:px-8">
        <h1 className="sr-only">{match.home.name} contra {match.away.name}</h1>
        {team(match.home, forms[0])}
        <div className="text-center">{children}</div>
        {team(match.away, forms[1], true)}
      </div>
      {foot && <div className="border-t border-white/[0.06] px-4 py-3 text-center text-[13px] text-soft sm:px-8">{foot}</div>}
    </section>
  );
}

export function MatchInfo({ match }: { match: Match }) {
  const venue = venueOf(match.home.name);
  return (
    <>
      <p className="text-[13px] text-soft">{match.season.competition.name}{match.matchday && ` • Jornada ${match.matchday}`}</p>
      {match.status === "finished" && <p className="figures text-4xl">{match.home_goals} — {match.away_goals}</p>}
      <p className={match.status === "finished" ? "text-sm" : "my-1 text-base font-semibold sm:text-xl"}><Kickoff iso={match.kickoff_at} precise={match.kickoff_precision === "time"} /></p>
      {venue && <p className="text-[13px] text-soft max-sm:hidden">{venue[0]}</p>}
    </>
  );
}
