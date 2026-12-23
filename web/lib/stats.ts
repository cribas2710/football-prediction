import type { Match, Team } from "./types.ts";

export type Result = "W" | "D" | "L";

export type Row = {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  /** Puntos que sumaban las probabilidades del modelo antes de cada partido. */
  expected: number;
  form: Result[];
  cleanSheets: number;
  btts: number;
  over25: number;
  homePoints: number;
  awayPoints: number;
};

export const isFinished = (m: Match) => m.status === "finished" && m.home_goals !== null && m.away_goals !== null;

const byDate = (a: Match, b: Match) => a.kickoff_at.localeCompare(b.kickoff_at);
const resultOf = (own: number, other: number): Result => (own > other ? "W" : own < other ? "L" : "D");
const POINTS = { W: 3, D: 1, L: 0 };

export function leagueTable(matches: Match[]): Row[] {
  const rows = new Map<number, Row>();
  const row = (team: Team) => {
    if (!rows.has(team.id))
      rows.set(team.id, {
        team, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, expected: 0,
        form: [], cleanSheets: 0, btts: 0, over25: 0, homePoints: 0, awayPoints: 0,
      });
    return rows.get(team.id)!;
  };
  for (const m of [...matches].sort(byDate)) {
    const sides = [row(m.home), row(m.away)];
    if (!isFinished(m)) continue;
    const goals = [m.home_goals!, m.away_goals!];
    sides.forEach((r, i) => {
      const [own, other] = [goals[i], goals[1 - i]];
      const result = resultOf(own, other);
      r.played++;
      r[result === "W" ? "won" : result === "D" ? "drawn" : "lost"]++;
      r.goalsFor += own;
      r.goalsAgainst += other;
      r.points += POINTS[result];
      r[i === 0 ? "homePoints" : "awayPoints"] += POINTS[result];
      r.form.push(result);
      if (other === 0) r.cleanSheets++;
      if (own > 0 && other > 0) r.btts++;
      if (own + other > 2) r.over25++;
      if (m.forecast) r.expected += 3 * (i === 0 ? m.forecast.p_home : m.forecast.p_away) + m.forecast.p_draw;
    });
  }
  return [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor ||
      a.team.name.localeCompare(b.team.name),
  );
}

export function streak(form: Result[]) {
  if (!form.length) return null;
  const result = form[form.length - 1];
  let length = 0;
  while (length < form.length && form[form.length - 1 - length] === result) length++;
  return { result, length };
}

/** Favorito de cada partido por jugar, del mas claro al menos claro. El empate no cuenta como favorito. */
export function clearest(matches: Match[], limit = 5) {
  return matches.filter((m) => m.status === "scheduled" && m.forecast).map((match) => {
    const { p_home, p_away } = match.forecast!;
    return p_home >= p_away ? { match, side: "home" as const, p: p_home } : { match, side: "away" as const, p: p_away };
  }).sort((a, b) => b.p - a.p).slice(0, limit);
}

/** Rachas vivas de dos o mas partidos, de la mas larga a la mas corta. */
export function runs<R extends Pick<Row, "team" | "form">>(rows: R[]) {
  const longest = (keeps: (r: Result) => boolean) => rows
    .map((row) => ({ row, length: row.form.length - 1 - row.form.findLastIndex((r) => !keeps(r)) }))
    .filter((r) => r.length > 1).sort((a, b) => b.length - a.length);
  return { winning: longest((r) => r === "W"), unbeaten: longest((r) => r !== "L"), winless: longest((r) => r !== "W") };
}

export function meetings(matches: Match[], teamId: number) {
  const summary = { wins: 0, draws: 0, losses: 0, over25: 0, btts: 0, goals: 0, total: 0 };
  for (const m of matches.filter(isFinished)) {
    const [h, a] = [m.home_goals!, m.away_goals!];
    const result = m.home.id === teamId ? resultOf(h, a) : resultOf(a, h);
    summary[result === "W" ? "wins" : result === "D" ? "draws" : "losses"]++;
    summary.total++;
    summary.goals += h + a;
    if (h + a > 2) summary.over25++;
    if (h > 0 && a > 0) summary.btts++;
  }
  return { ...summary, goals: summary.total ? summary.goals / summary.total : 0 };
}

export type Trend = { key: string; side: "home" | "away" | "both"; text: string; count: number; total: number; share: number };

/** Lo que mas se ha repetido en los ultimos 10 partidos de cada equipo. */
export function trends(matches: Match[], home: Team, away: Team): Trend[] {
  const last = (team: Team) =>
    [...matches].sort(byDate).filter((m) => isFinished(m) && (m.home.id === team.id || m.away.id === team.id)).slice(-10)
      .map((m) => (m.home.id === team.id ? [m.home_goals!, m.away_goals!] : [m.away_goals!, m.home_goals!]));
  const found: Trend[] = [];
  const add = (key: string, side: Trend["side"], text: string, games: number[][], when: (own: number, other: number) => boolean) => {
    const count = games.filter(([own, other]) => when(own, other)).length;
    if (games.length) found.push({ key, side, text, count, total: games.length, share: count / games.length });
  };
  const [h, a] = [last(home), last(away)];
  for (const [side, team, games] of [["home", home, h], ["away", away, a]] as const) {
    add(`${side}-scores`, side, `${team.name} marca`, games, (own) => own > 0);
    add(`${side}-concedes`, side, `${team.name} recibe gol`, games, (_, other) => other > 0);
    add(`${side}-unbeaten`, side, `${team.name} no pierde`, games, (own, other) => own >= other);
    add(`${side}-winless`, side, `${team.name} no gana`, games, (own, other) => own <= other);
  }
  add("both-over15", "both", "Más de 1.5 goles", [...h, ...a], (own, other) => own + other > 1);
  add("both-over25", "both", "Más de 2.5 goles", [...h, ...a], (own, other) => own + other > 2);
  add("both-under25", "both", "Menos de 2.5 goles", [...h, ...a], (own, other) => own + other < 3);
  add("both-btts", "both", "Marcan los dos", [...h, ...a], (own, other) => own > 0 && other > 0);
  return found.sort((x, y) => y.share - x.share || y.total - x.total);
}

export type Outcome = "home" | "draw" | "away";

export const outcomeOf = (m: Match): Outcome =>
  m.home_goals! > m.away_goals! ? "home" : m.home_goals! < m.away_goals! ? "away" : "draw";

export const favourite = (f: { p_home: number; p_draw: number; p_away: number }): Outcome =>
  f.p_home >= f.p_draw && f.p_home >= f.p_away ? "home" : f.p_away >= f.p_draw ? "away" : "draw";

export function hitRate(matches: Match[]) {
  const usable = matches.filter((m) => isFinished(m) && m.forecast);
  const hits = usable.filter((m) => favourite(m.forecast!) === outcomeOf(m)).length;
  return { hits, total: usable.length, share: usable.length ? hits / usable.length : 0 };
}

export function calibration(matches: Match[]) {
  const bins = new Map<number, { sum: number; happened: number; count: number }>();
  for (const m of matches) {
    if (!isFinished(m) || !m.forecast) continue;
    const real = outcomeOf(m);
    for (const side of ["home", "draw", "away"] as const) {
      const p = m.forecast[`p_${side}`];
      const key = Math.min(9, Math.floor(p * 10));
      const bin = bins.get(key) ?? { sum: 0, happened: 0, count: 0 };
      bins.set(key, { sum: bin.sum + p, happened: bin.happened + (side === real ? 1 : 0), count: bin.count + 1 });
    }
  }
  return [...bins].sort(([a], [b]) => a - b)
    .map(([, b]) => ({ predicted: b.sum / b.count, observed: b.happened / b.count, count: b.count }));
}

/** Decide que siglas caben sin pisarse ni tapar otra camiseta. Medidas en pixeles aproximados. */
export function freeLabels(
  points: { x: number; y: number }[], domain: { x: [number, number]; y: [number, number] }, { reversed = false, width = 340 } = {},
) {
  const place = (v: number, [from, to]: [number, number]) => (v - from) / (to - from);
  const spots = points.map((p) => {
    const y = place(p.y, domain.y);
    return { x: place(p.x, domain.x) * width, y: (reversed ? y : 1 - y) * 290 };
  });
  const kept: { x: number; y: number }[] = [];
  return spots.map((spot, i) => {
    const label = { x: spot.x, y: spot.y + 16 };
    const free = spots.every((s, j) => j === i || Math.abs(s.x - label.x) > 24 || Math.abs(s.y - label.y) > 15) &&
      kept.every((k) => Math.abs(k.x - label.x) > 28 || Math.abs(k.y - label.y) > 12);
    if (free) kept.push(label);
    return free;
  });
}

/** Partidos ya jugados por un equipo antes de `until`, del mas reciente al mas antiguo. */
export const lastOf = (season: Match[], team: number, until: string) =>
  season.filter((m) => isFinished(m) && m.kickoff_at < until && (m.home.id === team || m.away.id === team)).toSorted((a, b) => b.kickoff_at.localeCompare(a.kickoff_at));
