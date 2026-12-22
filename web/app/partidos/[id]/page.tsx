import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, BoltIcon } from "@/components/icons";
import { Lineups } from "@/components/lineups";
import { GoalMarkets, ResultMarkets } from "@/components/markets";
import { ExactScore, KeyPlayers, Meetings, Styles, Trends, type KeyPlayer, type Style } from "@/components/match-blocks";
import { MatchHead, MatchInfo } from "@/components/match-head";
import { MatchTabs } from "@/components/match-tabs";
import { buttonClass, Panel, quietButtonClass, ResultBar } from "@/components/ui";
import { advancedTable, bestValue, percentile, simulatedOdds, type TeamStats } from "@/lib/advanced";
import { getMeetings, getSeason } from "@/lib/data";
import { note } from "@/lib/data-source";
import { decimal, fairOdds, percent } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { contributions } from "@/lib/lineup";
import { markets } from "@/lib/markets";
import { requireMatch } from "@/lib/page-match";
import { getLineup } from "@/lib/player-data";
import { trends } from "@/lib/stats";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await requireMatch(params);
  return { title: `${shortName(m.home.name)} - ${shortName(m.away.name)}` };
}

type Measure = [name: string, value: (r: TeamStats) => number, lowerIsBetter?: boolean];
const PROFILE: Measure[] = [
  ["Ataque", (r) => r.xg], ["Presión", (r) => r.ppda, true], ["Posesión", (r) => r.possession],
  ["Contraataque", (r) => r.counter], ["Defensa", (r) => r.xga, true], ["Balón parado", (r) => r.setPieces],
];
const RANKING: Measure[] = [
  ["Ataque posicional", (r) => r.progressive], ["Presión alta (PPDA)", (r) => r.ppda, true], ["Contraataque directo", (r) => r.counter],
  ["Dominio (Field Tilt)", (r) => r.fieldTilt], ["Solidez defensiva", (r) => r.xga, true], ["Balón parado", (r) => r.setPieces],
];

export default async function Page({ params }: Props) {
  const match = await requireMatch(params);
  const [season, h2h] = await Promise.all([getSeason(), getMeetings(match.home.id, match.away.id, match.kickoff_at)]);
  // Un partido jugado se analiza solo con lo que habia pasado antes.
  const before = season.filter((m) => m.kickoff_at < match.kickoff_at);
  const [home, away] = [shortName(match.home.name), shortName(match.away.name)];
  const list = trends(before, { ...match.home, name: home }, { ...match.away, name: away }).filter((t) => t.share >= 0.5);
  const f = match.forecast;
  const groups = f ? markets(f.score_matrix, home, away) : [];
  const rows = advancedTable(before).filter((r) => r.played);
  const [h, a] = [match.home, match.away].map((t) => rows.find((r) => r.team.id === t.id));
  const compare = (measures: Measure[]): Style[] => h && a ? measures.map(([name, value, lower]) => ({ name, home: percentile(rows, h, value, lower), away: percentile(rows, a, value, lower) })) : [];
  const profile = compare(PROFILE);
  const strength = (side: "home" | "away") => profile.toSorted((x, y) => y[side] - x[side])[0]?.name;
  const [xiHome, xiAway] = [getLineup(match.home.name), getLineup(match.away.name)];
  const players: KeyPlayer[] = f && xiHome && xiAway
    ? ([["home", contributions(xiHome, f.lambda_home)], ["away", contributions(xiAway, f.lambda_away)]] as const)
      .flatMap(([side, all]) => all.map((p) => ({ ...p, side, shots: 1 - (1 - p.goal) ** 3.2 }))).sort((x, y) => y.goal - x.goal)
    : [];
  const value = match.status === "scheduled" ? bestValue(simulatedOdds(match)) : null;

  return (
    <>
      <MatchTabs match={match} />
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4">
        <nav aria-label="Ruta" className="flex flex-wrap items-center gap-1.5 text-[13px] text-soft">
          <Link href="/partidos" className="hover:text-text">Partidos</Link><ChevronRight size={13} />{match.season.competition.name}
          {match.matchday && <><ChevronRight size={13} />Jornada {match.matchday}</>}<ChevronRight size={13} /><span className="text-text">{home} vs {away}</span>
        </nav>
        <div id="resumen" className="grid scroll-mt-32 grid-cols-1 gap-4">
          <MatchHead match={match} forms={[h?.form ?? [], a?.form ?? []]}><MatchInfo match={match} /></MatchHead>
          {f ? (
            <section className="card grid items-center gap-x-8 gap-y-5 px-4 py-4 sm:px-6 lg:grid-cols-[auto_minmax(0,1fr)_260px]">
              <div className="lg:border-r lg:border-white/[0.06] lg:pr-8">
                <p className="text-[13px] text-soft">{match.status === "finished" ? "Recalculado con datos anteriores" : "Predicción del modelo"}</p>
                <p className="text-lg font-semibold whitespace-nowrap">Goles esperados: {decimal(f.lambda_home)} - {decimal(f.lambda_away)}</p>
              </div>
              <div>
                <p className="mb-2 flex justify-between gap-3 text-sm font-semibold"><span>{home}: {percent(f.p_home)}</span><span className="text-soft">Empate: {percent(f.p_draw)}</span><span>{away}: {percent(f.p_away)}</span></p>
                <ResultBar className="h-2.5" parts={[[f.p_home, "bg-home"], [f.p_draw, "bg-draw"], [f.p_away, "bg-away"]]} />
                {value && (
                  <p className="mt-2 text-right text-[13px] text-soft">
                    <span className="rounded bg-mint/15 px-1.5 py-0.5 font-semibold text-mint">+EV</span> {note(["odds"]) ? "simulado " : ""}en {{ home, draw: "Empate", away }[value.side]} ({decimal(value.price, 2)} vs {fairOdds(value.p)})
                  </p>
                )}
              </div>
              <Link href={`/partidos/${match.id}/simulador`} className={`${buttonClass} w-full`}><BoltIcon size={18} />Simular partido</Link>
            </section>
          ) : <Panel><p className="px-5 py-5 text-sm text-soft">Este partido todavía no tiene probabilidades.</p></Panel>}
          {xiHome && xiAway && <Lineups home={xiHome} away={xiAway} duel={profile.length ? `${strength("home")} vs ${strength("away")}` : undefined} />}
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {f && <ResultMarkets groups={groups.filter((g) => !g.trial)} />}
          <Meetings matches={h2h} home={match.home} action={<Link href={`/partidos/${match.id}/comparar`} className={quietButtonClass}>Comparar equipos</Link>} />
        </div>
        <div id="goles" className="grid scroll-mt-32 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {f && <GoalMarkets groups={groups.filter((g) => g.trial && g.name !== "Marcador exacto")} />}
          {list.length > 0 && <Trends list={list} />}
          {f && <div className="min-w-0 lg:col-span-2"><ExactScore matrix={f.score_matrix} home={home} away={away} /></div>}
        </div>
        {players.length > 0 && <KeyPlayers players={players} home={home} away={away} />}
        {profile.length > 0 && <Styles home={home} away={away} profile={profile} ranking={compare(RANKING)} />}
      </div>
    </>
  );
}
