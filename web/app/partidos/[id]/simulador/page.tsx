import type { Metadata } from "next";
import { MatchHead, MatchInfo } from "@/components/match-head";
import { MatchTabs } from "@/components/match-tabs";
import { Simulator } from "@/components/simulator";
import { matchMetrics } from "@/lib/advanced";
import { getMeetings, getSeason } from "@/lib/data";
import { shortName, venueOf } from "@/lib/kits";
import { backtest } from "@/lib/match-sim";
import { requireMatch } from "@/lib/page-match";
import { getLineup } from "@/lib/player-data";
import { leagueTable } from "@/lib/stats";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await requireMatch(params);
  return { title: `Simulador: ${shortName(m.home.name)} - ${shortName(m.away.name)}` };
}

export default async function Page({ params }: Props) {
  const match = await requireMatch(params);
  const [season, h2h] = await Promise.all([getSeason(), getMeetings(match.home.id, match.away.id, match.kickoff_at)]);
  const before = season.filter((m) => m.kickoff_at < match.kickoff_at);
  const table = leagueTable(before);
  const form = (id: number) => table.find((r) => r.team.id === id)?.form ?? [];
  const xi = [getLineup(match.home.name), getLineup(match.away.name)];
  if (!match.forecast || !xi[0] || !xi[1]) {
    return (
      <>
        <MatchTabs match={match} page="simulator" />
        <MatchHead match={match} forms={[form(match.home.id), form(match.away.id)]} foot="Este partido todavía no tiene datos para simularse."><MatchInfo match={match} /></MatchHead>
      </>
    );
  }
  return (
    <Simulator match={{ ...match, forecast: match.forecast }} matrix={match.forecast.score_matrix} xi={[xi[0], xi[1]]}
      forms={[form(match.home.id), form(match.away.id)]} metrics={matchMetrics(match)} venue={venueOf(match.home.name)?.join(", ") ?? ""}
      records={[backtest(before, match.home.id), backtest(before, match.away.id)]} meetings={h2h.slice(0, 5)} />
  );
}
