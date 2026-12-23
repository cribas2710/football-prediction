import type { Metadata } from "next";
import { StatsBoard } from "@/components/stats-board";
import { advancedTable } from "@/lib/advanced";
import { getSeason } from "@/lib/data";
import { isFinished } from "@/lib/stats";

export const metadata: Metadata = { title: "Estadísticas" };

export default async function Page() {
  const season = await getSeason();
  const rounds = [...Map.groupBy(season, (m) => m.matchday).values()].filter((r) => r.every(isFinished)).length;
  return <StatsBoard rows={advancedTable(season).filter((r) => r.played)} season={season[0].season.label} rounds={rounds} />;
}
