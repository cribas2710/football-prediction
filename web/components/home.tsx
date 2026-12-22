"use client";
import { useState, type ReactNode } from "react";
import type { TeamStats } from "@/lib/advanced";
import { DEFAULT_LEAGUE, leagueBySlug } from "@/lib/leagues";
import type { PlayerRow } from "@/lib/players";
import type { Match } from "@/lib/types";
import { LeagueLogo } from "./league-logo";
import { LeaguesNav } from "./leagues-nav";
import { PlayerTable } from "./player-table";
import { AttackDefence, PointsChart, Ranking } from "./team-charts";
import { Standings } from "./team-tables";
import { quietButtonClass } from "./ui";
import { Upcoming } from "./upcoming";

const side = "xl:sticky xl:top-[72px] xl:max-h-[calc(100dvh-88px)] xl:overflow-y-auto xl:self-start";

export function HomeBoard({ hero, rows, players, matches, renderedAt }: {
  hero: ReactNode; rows: TeamStats[]; players: PlayerRow[]; matches: Match[]; renderedAt: string;
}) {
  const [slug, setSlug] = useState(DEFAULT_LEAGUE.slug);
  const league = leagueBySlug(slug);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_290px] min-[1500px]:grid-cols-[240px_minmax(0,1fr)_310px]">
      <h1 className="sr-only">Proyecto FP: {league.name}</h1>
      <div className={`${side} max-lg:hidden lg:max-xl:sticky lg:max-xl:top-[72px] lg:max-xl:self-start`}><LeaguesNav active={slug} onChange={setSlug} /></div>
      <details className="lg:hidden">
        <summary className="card flex h-11 items-center gap-2.5 px-4 text-sm font-medium"><LeagueLogo slug={slug} size={20} />{league.name}<span className="ml-auto text-[13px] text-soft">Cambiar liga</span></summary>
        <div className="mt-2"><LeaguesNav active={slug} onChange={setSlug} /></div>
      </details>
      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        {hero}
        {league.code ? (
          <>
            <div id="clasificacion" className="min-w-0 scroll-mt-20"><Standings rows={rows} league={league.name} /></div>
            <PlayerTable players={players} limit={8} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <AttackDefence rows={rows} />
              <PointsChart rows={rows} />
              <Ranking rows={rows} kind="btts" />
              <Ranking rows={rows} kind="over25" />
            </div>
          </>
        ) : (
          <section className="card grid justify-items-center gap-3 px-5 py-14 text-center">
            <LeagueLogo slug={slug} size={48} />
            <p className="font-semibold">{league.name}</p>
            <p className="text-sm text-soft">Todavía no tenemos datos de esta competición.</p>
            <button type="button" onClick={() => setSlug(DEFAULT_LEAGUE.slug)} className={quietButtonClass}>Ver la {DEFAULT_LEAGUE.name}</button>
          </section>
        )}
      </div>
      <div className={`${side} lg:max-xl:col-start-2`}><Upcoming matches={matches} renderedAt={renderedAt} /></div>
    </div>
  );
}
