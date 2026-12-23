import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, BoltIcon } from "@/components/icons";
import { Lineups } from "@/components/lineups";
import { GoalMarkets, ResultMarkets } from "@/components/markets";
import { ExactScore, KeyPlayers, Meetings, Styles, Trends, type KeyPlayer, type Style } from "@/components/match-blocks";
import { MatchHead, MatchInfo } from "@/components/match-head";
import { MatchTabs } from "@/components/match-tabs";
import { ShotMap } from "@/components/shot-map";
import { buttonClass, Panel, quietButtonClass, ResultBar } from "@/components/ui";
import { advancedTable, percentile, type TeamStats } from "@/lib/advanced";
import { getMeetings, getSeason, getShots, getTeamMetrics } from "@/lib/data";
import { decimal, percent } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { contributions } from "@/lib/lineup";
import { markets } from "@/lib/markets";
import { requireMatch } from "@/lib/page-match";
import { getLineups } from "@/lib/player-data";
import { sideOf } from "@/lib/shots";
import { lastOf, trends } from "@/lib/stats";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await requireMatch(params);
  return { title: `${shortName(m.home.name)} - ${shortName(m.away.name)}` };
}

type Measure = [name: string, value: (r: TeamStats) => number, lowerIsBetter?: boolean];
const PROFILE: Measure[] = [
  ["Ataque", (r) => r.xg / r.measured], ["Presión", (r) => r.ppda, true], ["Posesión", (r) => r.possession],
  ["Contraataque", (r) => r.counter], ["Defensa", (r) => r.xga / r.measured, true], ["Balón parado", (r) => r.setPieces],
];
const RECENT = 5;
const RANKING: Measure[] = [
  ["Ataque posicional", (r) => r.progressive], ["Presión alta (PPDA)", (r) => r.ppda, true], ["Contraataque directo", (r) => r.counter],
  ["Dominio (Field Tilt)", (r) => r.fieldTilt], ["Solidez defensiva", (r) => r.xga / r.measured, true], ["Balón parado", (r) => r.setPieces],
];

export default async function Page({ params }: Props) {
  const match = await requireMatch(params);
  const [season, h2h, metrics] = await Promise.all([getSeason(), getMeetings(match.home.id, match.away.id, match.kickoff_at), getTeamMetrics(match.season.label)]);
  // Un partido jugado se analiza solo con lo que habia pasado antes.
  const before = season.filter((m) => m.kickoff_at < match.kickoff_at);
  const [home, away] = [shortName(match.home.name), shortName(match.away.name)];
  const list = trends(before, { ...match.home, name: home }, { ...match.away, name: away }).filter((t) => t.share >= 0.5);
  const f = match.forecast;
  const groups = f ? markets(f.score_matrix, home, away) : [];
  const rows = advancedTable(before, metrics).filter((r) => r.played);
  const [h, a] = [match.home, match.away].map((t) => rows.find((r) => r.team.id === t.id));
  const measured = rows.filter((r) => r.measured);
  const compare = (measures: Measure[]): Style[] => h?.measured && a?.measured ? measures.map(([name, value, lower]) => ({ name, home: percentile(measured, h, value, lower), away: percentile(measured, a, value, lower) })) : [];
  const profile = compare(PROFILE);
  const strength = (side: "home" | "away") => profile.toSorted((x, y) => y[side] - x[side])[0]?.name;
  // Jugado: sus tiros. Por jugar: los de los cinco ultimos partidos de cada equipo.
  const finished = match.status === "finished";
  const recent = [match.home, match.away].map((t) => new Set(finished ? [match.id] : lastOf(season, t.id, match.kickoff_at).slice(0, RECENT).map((m) => m.id)));
  const [[xiHome, xiAway], taken] = await Promise.all([getLineups(match, season), getShots([...new Set(recent.flatMap((r) => [...r]))])]);
  const rival = (matchId: number, team: number) => { const m = season.find((x) => x.id === matchId)!; return m.home.id === team ? m.away.id : m.home.id; };
  const shots = taken.flatMap((s) => {
    if (finished) return [{ ...s, side: sideOf(s, match.home.id) }];
    const by = s.own_goal ? rival(s.match_id, s.team_id) : s.team_id;
    return (["home", "away"] as const).filter((side, i) => by === match[side].id && recent[i].has(s.match_id)).map((side) => ({ ...s, side }));
  });
  const players: KeyPlayer[] = f && xiHome && xiAway
    ? ([["home", contributions(xiHome, f.lambda_home)], ["away", contributions(xiAway, f.lambda_away)]] as const)
      .flatMap(([side, all]) => all.map((p) => ({ ...p, side }))).sort((x, y) => y.goal - x.goal)
    : [];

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
              </div>
              <Link href={`/partidos/${match.id}/simulador`} className={`${buttonClass} w-full`}><BoltIcon size={18} />Simular partido</Link>
            </section>
          ) : <Panel><p className="px-5 py-5 text-sm text-soft">Este partido todavía no tiene probabilidades.</p></Panel>}
          {xiHome && xiAway && <Lineups home={xiHome} away={xiAway} played={finished} duel={profile.length ? `${strength("home")} vs ${strength("away")}` : undefined} />}
        </div>
        {shots.length > 0 && <ShotMap shots={shots} home={match.home.name} away={match.away.name}
          title={finished ? "Mapa de tiros" : "Desde dónde tira cada equipo"} note={finished ? undefined : `Últimos ${RECENT} partidos de cada uno`} />}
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
