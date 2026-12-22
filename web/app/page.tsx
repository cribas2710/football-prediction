import Link from "next/link";
import { Kickoff } from "@/components/clock";
import { Kit } from "@/components/kit";
import { NextMatches } from "@/components/next-matches";
import { Pitch } from "@/components/pitch";
import { Standings } from "@/components/standings";
import { Panel, TeamLink } from "@/components/ui";
import { getSeason } from "@/lib/data";
import { signed } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { leagueTable, streak, type Row } from "@/lib/stats";

export default async function Home() {
  const season = await getSeason();
  const rows = leagueTable(season);
  const upcoming = season.filter((m) => m.status === "scheduled" && m.forecast);
  // El cruce mas atractivo de la proxima jornada: los dos equipos con mas puntos juntos.
  const points = new Map(rows.map((r) => [r.team.id, r.points]));
  const round = upcoming.filter((m) => m.matchday === upcoming[0]?.matchday);
  const main = round.toSorted((a, b) =>
    points.get(b.home.id)! + points.get(b.away.id)! - points.get(a.home.id)! - points.get(a.away.id)!)[0];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[290px_minmax(0,1fr)_300px] xl:grid-rows-[auto_1fr]">
      <h1 className="sr-only">Premier League hoy</h1>
        {main?.forecast && (
          <Link href={`/partidos/${main.id}`} className="block self-start bg-panel lg:col-start-1 xl:col-start-2">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-4 sm:px-5">
              <span className="flex min-w-0 flex-col items-center gap-1.5 text-base sm:flex-row sm:gap-3 font-bold sm:text-2xl"><Kit team={main.home.name} size={36} /><span className="truncate">{shortName(main.home.name)}</span></span>
              <span className="text-center text-sm text-soft"><Kickoff iso={main.kickoff_at} /></span>
              <span className="flex min-w-0 flex-col items-center gap-1.5 text-base font-bold sm:flex-row-reverse sm:gap-3 sm:text-2xl"><Kit team={main.away.name} size={36} /><span className="truncate">{shortName(main.away.name)}</span></span>
            </div>
            <Pitch forecast={main.forecast} home={main.home.name} away={main.away.name} />
          </Link>
        )}
      <div className="xl:col-start-1 xl:row-span-2 xl:row-start-1 lg:max-xl:col-start-2 lg:max-xl:row-span-2 lg:max-xl:row-start-1">
        <NextMatches matches={season} renderedAt={new Date().toISOString()} />
      </div>
      <div className="min-w-0 lg:col-start-1 xl:col-start-2"><Standings rows={rows} /></div>
      <div className="grid content-start gap-4 sm:max-xl:grid-cols-2 lg:max-xl:col-span-2 xl:col-start-3 xl:row-span-2 xl:row-start-1"><Leaders rows={rows} /></div>
    </div>
  );
}

function Leaders({ rows }: { rows: Row[] }) {
  const best = (score: (r: Row) => number) => rows.toSorted((a, b) => score(b) - score(a)).slice(0, 3);
  const wins = (r: Row) => { const s = streak(r.form); return s?.result === "W" ? s.length : 0; };
  const lists: [string, Row[], (r: Row) => string][] = [
    ["Más goles", best((r) => r.goalsFor), (r) => `${r.goalsFor}`],
    ["Menos goles recibidos", best((r) => -r.goalsAgainst), (r) => `${r.goalsAgainst}`],
    ["Victorias seguidas", best(wins).filter(wins), (r) => `${wins(r)}`],
    ["Por encima de lo esperado", best((r) => r.points - r.expected), (r) => signed(r.points - r.expected, 1)],
  ];
  return lists.filter(([, list]) => list.length).map(([title, list, value]) => (
    <Panel key={title} title={title}>
      <ol className="px-4 py-2 sm:px-5">
        {list.map((r, i) => (
          <li key={r.team.id} className={`flex items-center justify-between gap-3 py-2 ${i ? "text-[15px]" : "text-lg font-semibold"}`}>
            <TeamLink team={r.team} size={i ? 20 : 30} />
            <span className={`figures ${i ? "text-lg text-soft" : "text-4xl"}`}>{value(r)}</span>
          </li>
        ))}
      </ol>
    </Panel>
  ));
}
