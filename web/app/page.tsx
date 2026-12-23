import { Hero } from "@/components/hero";
import { HomeBoard } from "@/components/home";
import { advancedTable } from "@/lib/advanced";
import { getSeason, getTeamMetrics, getTeamRatings } from "@/lib/data";
import { getPlayers, TOP_SCORERS } from "@/lib/player-data";

export default async function Home() {
  const season = await getSeason();
  const [metrics, ratings, { players }] = await Promise.all([getTeamMetrics(season[0].season.label), getTeamRatings(), getPlayers(season)]);
  const rows = advancedTable(season, metrics, ratings);
  // Ya vienen ordenados por goles.
  const topScorer = (team: string) => players.find((p) => p.team === team && p.goals > 0);
  const upcoming = season.filter((m) => m.status === "scheduled" && m.forecast);
  // El cruce mas atractivo de la proxima jornada: los dos equipos con mas puntos juntos.
  const points = new Map(rows.map((r) => [r.team.id, r.points]));
  const total = (m: (typeof season)[number]) => points.get(m.home.id)! + points.get(m.away.id)!;
  const main = upcoming.filter((m) => m.matchday === upcoming[0]?.matchday).toSorted((a, b) => total(b) - total(a))[0];
  return (
    <HomeBoard rows={rows.filter((r) => r.played)} players={players.slice(0, TOP_SCORERS)} renderedAt={new Date().toISOString()}
      matches={season}
      hero={main && <Hero match={main} players={[topScorer(main.home.name), topScorer(main.away.name)]} />} />
  );
}
