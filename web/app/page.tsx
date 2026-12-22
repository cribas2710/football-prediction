import { Hero } from "@/components/hero";
import { HomeBoard } from "@/components/home";
import { advancedTable } from "@/lib/advanced";
import { getSeason } from "@/lib/data";
import { getPlayers, topScorer } from "@/lib/player-data";

export default async function Home() {
  const season = await getSeason();
  const rows = advancedTable(season);
  const upcoming = season.filter((m) => m.status === "scheduled" && m.forecast);
  // El cruce mas atractivo de la proxima jornada: los dos equipos con mas puntos juntos.
  const points = new Map(rows.map((r) => [r.team.id, r.points]));
  const total = (m: (typeof season)[number]) => points.get(m.home.id)! + points.get(m.away.id)!;
  const main = upcoming.filter((m) => m.matchday === upcoming[0]?.matchday).toSorted((a, b) => total(b) - total(a))[0];
  return (
    <HomeBoard rows={rows.filter((r) => r.played)} players={getPlayers()} renderedAt={new Date().toISOString()}
      matches={season.filter((m) => m.status !== "finished").slice(0, 30)}
      hero={main && <Hero match={main} players={[topScorer(main.home.name)?.name, topScorer(main.away.name)?.name]} />} />
  );
}
