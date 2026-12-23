import type { SideMetrics } from "./advanced.ts";
import { assistWeight, goalWeight, type Lineup, type Starter } from "./lineup.ts";
import { clamp, normal, pick, poisson, round, type Random } from "./random.ts";
import { favourite, isFinished, outcomeOf } from "./stats.ts";
import { topScores } from "./markets.ts";
import type { Match, Matrix, Probabilities } from "./types.ts";

export type Side = "home" | "away";
export type Score = { home: number; away: number };
export type MatchEvent = { type: "goal" | "card" | "chance"; side: Side; minute: number; player: Starter; assist?: Starter; xg?: number };
type Pair = readonly [Lineup, Lineup];
export const SIDES = ["home", "away"] as const;

/** El marcador sale del modelo. Quien marca, cuando y las tarjetas son SIMULADOS. */
export function matchEvents(xi: Pair, score: Score, random: Random): MatchEvent[] {
  const events: MatchEvent[] = [];
  const used = new Set<number>();
  const minute = () => {
    for (;;) {
      const m = 2 + Math.floor(random() * 88);
      if (!used.has(m)) { used.add(m); return m; }
    }
  };
  SIDES.forEach((side, i) => {
    const team = xi[i].starters;
    for (let n = 0; n < score[side]; n++) {
      const player = pick(team, goalWeight, random);
      const assist = random() < 0.75 ? pick(team.filter((p) => p !== player), assistWeight, random) : undefined;
      events.push({ type: "goal", side, minute: minute(), player, assist, xg: round(0.08 + random() * 0.6, 2) });
    }
    const booked = new Set<Starter>();
    for (let n = Math.min(4, poisson(1.7, random)); n > 0; n--) {
      const player = pick(team.filter((p) => !booked.has(p)), (p) => (p.role === "POR" ? 0.1 : p.line === "Offence" ? 0.6 : 1.4), random);
      booked.add(player);
      events.push({ type: "card", side, minute: minute(), player });
    }
    if (random() < 0.6) events.push({ type: "chance", side, minute: minute(), player: pick(team, goalWeight, random) });
  });
  return events.sort((a, b) => a.minute - b.minute);
}

export const playerKey = (side: Side, p: Starter) => `${side}-${p.id}`;

/** SIMULADO. Nota de 0 a 10 de cada titular. */
export function ratings(xi: Pair, events: MatchEvent[], score: Score, random: Random) {
  const marks = new Map<string, number>();
  SIDES.forEach((side, i) => {
    const margin = (score[side] - score[side === "home" ? "away" : "home"]) * 0.15;
    for (const p of xi[i].starters) {
      const count = (when: (e: MatchEvent) => boolean) => events.filter((e) => e.side === side && when(e)).length;
      marks.set(playerKey(side, p), round(clamp(
        6.8 + margin + normal(random) * 0.3 + count((e) => e.type === "goal" && e.player === p) * 0.9 +
        count((e) => e.assist === p) * 0.5 - count((e) => e.type === "card" && e.player === p) * 0.3, 4, 10)));
    }
  });
  return marks;
}

/** SIMULADO, salvo los goles. */
export function boxScore(metrics: { home: SideMetrics; away: SideMetrics }, lambdas: Score, score: Score, events: MatchEvent[], random: Random) {
  const possession = Math.round(clamp(metrics.home.possession + normal(random) * 3, 25, 75));
  return Object.fromEntries(SIDES.map((side) => {
    const [goals, other] = [score[side], side === "home" ? score.away : score.home];
    const onTarget = goals + poisson(Math.max(0.5, lambdas[side] * 1.9), random);
    return [side, {
      possession: side === "home" ? possession : 100 - possession,
      onTarget, shots: onTarget + 3 + poisson(5, random),
      xg: round(Math.max(0.1, lambdas[side] + normal(random) * 0.2), 2),
      corners: poisson(2 + lambdas[side] * 2, random), fouls: 6 + poisson(5, random),
      yellow: events.filter((e) => e.type === "card" && e.side === side).length, conceded: other,
    }];
  })) as Record<Side, { possession: number; onTarget: number; shots: number; xg: number; corners: number; fouls: number; yellow: number; conceded: number }>;
}

/** SIMULADO. Peligro minuto a minuto, de -1 (visitante) a 1 (local). */
export function momentum(events: MatchEvent[], home: number, away: number, random: Random): number[] {
  const tilt = ((home - away) / (home + away || 1)) * 0.25;
  const waves = Array.from({ length: 5 }, () => ({ size: 0.12 + random() * 0.16, speed: 0.08 + random() * 0.22, shift: random() * 6.28 }));
  const force = { goal: 0.75, chance: 0.5, card: 0 };
  return Array.from({ length: 91 }, (_, t) => {
    const base = waves.reduce((s, w) => s + w.size * Math.sin(t * w.speed + w.shift), tilt);
    const peaks = events.reduce((s, e) => s + (e.side === "home" ? 1 : -1) * force[e.type] * Math.exp(-((t - e.minute) ** 2) / 14), 0);
    return clamp(base * 0.7 + peaks, -1, 1);
  });
}

/** Juega `times` veces los tiros del equipo y devuelve la densidad del xG total. */
export function xgDensity(lambda: number, times: number, random: Random, top = 4, bins = 80) {
  const counts = new Array<number>(bins + 1).fill(0);
  for (let i = 0; i < times; i++) {
    const shots = 5 + poisson(8, random);
    let total = 0;
    for (let n = 0; n < shots; n++) total -= Math.log(1 - random()) * (lambda / 13);
    counts[Math.min(bins, Math.round((total / top) * bins))]++;
  }
  const width = 2.2;
  return counts.map((_, i) => ({
    x: (i / bins) * top,
    y: counts.slice(0, bins).reduce((s, n, j) => s + n * Math.exp(-((i - j) ** 2) / (2 * width ** 2)), 0) /
      (times * width * Math.sqrt(2 * Math.PI) * (top / bins)),
  }));
}

export type Tactic = "defend" | "balanced" | "attack";
const EFFECT: Record<Tactic, [own: number, other: number]> = { defend: [0.85, 0.85], balanced: [1, 1], attack: [1.15, 1.12] };

export const tacticalGoals = (home: number, away: number, h: Tactic, a: Tactic): Score => ({
  home: home * EFFECT[h][0] * EFFECT[a][1], away: away * EFFECT[a][0] * EFFECT[h][1],
});

/** Matriz de marcadores con los goles esperados ajustados. Los factores son orientativos. */
export function tacticalMatrix(home: number, away: number, h: Tactic, a: Tactic, size = 11): Matrix {
  const goals = tacticalGoals(home, away, h, a);
  const line = (mean: number) => {
    const p = [Math.exp(-mean)];
    for (let k = 1; k < size; k++) p.push((p[k - 1] * mean) / k);
    const sum = p.reduce((x, y) => x + y, 0);
    return p.map((x) => x / sum);
  };
  const [x, y] = [line(goals.home), line(goals.away)];
  return x.map((ph) => y.map((pa) => ph * pa));
}

/** El marcador mas probable entre los que dan ganador al favorito. */
function likelyScore(f: Probabilities) {
  const outcome = favourite(f);
  const matrix = tacticalMatrix(f.lambda_home, f.lambda_away, "balanced", "balanced");
  const best = topScores(matrix, matrix.length ** 2).find((s) => outcome === (s.home > s.away ? "home" : s.home < s.away ? "away" : "draw"))!;
  return `${best.home}-${best.away}`;
}

/** REAL: que habria dicho el modelo 24 horas antes y que paso. */
export function backtest(matches: Match[], teamId: number) {
  const games = matches.filter((m) => isFinished(m) && m.forecast && (m.home.id === teamId || m.away.id === teamId))
    .sort((a, b) => b.kickoff_at.localeCompare(a.kickoff_at))
    .map((m) => {
      const f = m.forecast!;
      const predicted = likelyScore(f);
      const real = `${m.home_goals}-${m.away_goals}`;
      return {
        match: m, predicted, real, hit: favourite(f) === outcomeOf(m), exact: predicted === real,
        overHit: f.p_over25 > 0.5 === m.home_goals! + m.away_goals! > 2,
      };
    });
  return {
    total: games.length, hits: games.filter((g) => g.hit).length, overs: games.filter((g) => g.overHit).length, last: games,
  };
}
export type Backtest = ReturnType<typeof backtest>;
