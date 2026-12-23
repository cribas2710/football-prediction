"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { TeamStats } from "@/lib/advanced";
import { DEFAULT_LEAGUE, leagueBySlug } from "@/lib/leagues";
import type { PlayerRow } from "@/lib/players";
import type { Match } from "@/lib/types";
import { LeagueLogo } from "./league-logo";
import { LeaguesNav } from "./leagues-nav";
import { PlayerTable } from "./player-table";
import { Favourites, Runs } from "./side-panels";
import { AttackDefence, GoalsChart, PointsChart, PressureChart, Ranking } from "./team-charts";
import { Standings } from "./team-tables";
import { quietButtonClass } from "./ui";
import { Upcoming } from "./upcoming";

export function HomeBoard({ hero, rows, players, matches, renderedAt }: {
  hero: ReactNode; rows: TeamStats[]; players: PlayerRow[]; matches: Match[]; renderedAt: string;
}) {
  const [slug, setSlug] = useState(DEFAULT_LEAGUE.slug);
  const league = leagueBySlug(slug);
  const measured = rows.filter((r) => r.measured);
  const guide = <><Favourites matches={matches} renderedAt={renderedAt} /><Runs rows={rows} /></>;
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="sr-only">Proyecto FP: {league.name}</h1>
      {/* Las tres columnas bajan con la pagina: debajo, las graficas usan todo el ancho. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_290px] min-[93.75rem]:grid-cols-[240px_minmax(0,1fr)_310px]">
        <div className="grid grid-cols-1 gap-4 max-lg:hidden"><LeaguesNav active={slug} onChange={setSlug} />{league.code && guide}</div>
        <details className="lg:hidden">
          <summary className="card flex h-11 items-center gap-2.5 px-4 text-sm font-medium"><LeagueLogo slug={slug} size={20} />{league.name}<span className="ml-auto text-[13px] text-soft">Cambiar liga</span></summary>
          <div className="mt-2"><LeaguesNav active={slug} onChange={setSlug} /></div>
        </details>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {hero}
          {league.code ? (
            <>
              <Standings rows={rows} league={league.name} />
              <PlayerTable players={players} limit={8} />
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
        <div className="grid grid-cols-1 gap-4 lg:max-xl:col-start-2">
          <Upcoming matches={matches} renderedAt={renderedAt} />
          {league.code && <Ranking rows={rows.filter((r) => !Number.isNaN(r.elo))} kind="elo" top={4} />}
          {league.code && <Ranking rows={rows} kind="last5" top={4} />}
        </div>
      </div>
      {league.code && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">{guide}</div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AttackDefence rows={rows} wide />
            <PointsChart rows={rows} wide />
            {measured.length > 0 && <GoalsChart rows={measured} title="Goles reales y esperados (xG)" />}
            {measured.length > 0 && <PressureChart rows={measured} title="Presión y dominio" />}
          </div>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2"><Ranking rows={rows} kind="btts" /><Ranking rows={rows} kind="over25" /></div>
          <Link href="/estadisticas" className={`${quietButtonClass} justify-self-center`}>Ver todas las estadísticas</Link>
        </>
      )}
    </div>
  );
}
