import { clamp, normal, round, seeded } from "./random.ts";
import { isFinished, leagueTable, type Row } from "./stats.ts";
import type { Match } from "./types.ts";

export type SideMetrics = {
  xg: number; possession: number; fieldTilt: number; ppda: number; progressive: number;
  /** Goles que esperaria recibir segun los tiros a puerta del rival. */
  psxg: number;
};

const bias = (id: number, what: string) => seeded(`${what}-${id}`)() * 2 - 1;

/** SIMULADO. Unica fuente de las metricas que aun no tenemos; todo lo demas se deriva de aqui. */
export function matchMetrics(m: Match): { home: SideMetrics; away: SideMetrics } {
  const random = seeded(`partido-${m.id}`);
  const [lh, la] = [m.forecast?.lambda_home ?? 1.5, m.forecast?.lambda_away ?? 1.2];
  const edge = lh / (lh + la) - 0.5;
  const xg = (lambda: number, goals: number | null) =>
    Math.max(0.15, 0.6 * lambda + 0.4 * (goals ?? lambda) + normal(random) * 0.25);
  const [xh, xa] = [xg(lh, m.home_goals), xg(la, m.away_goals)];
  const tilt = (what: string, size: number, spread: number) =>
    clamp(50 + edge * size + (bias(m.home.id, what) - bias(m.away.id, what)) * spread + normal(random) * 2, 25, 75);
  const [possession, territory] = [tilt("posesion", 40, 5), tilt("campo", 55, 5)];
  const side = (own: number, advantage: number, id: number, ball: number, field: number, against: number, conceded: number | null): SideMetrics => ({
    xg: own,
    possession: ball,
    fieldTilt: field,
    ppda: clamp(11.6 - advantage * 9 + bias(id, "presion") * 1.6 + normal(random) * 0.8, 6, 18),
    progressive: Math.max(12, 12 + ball * 0.62 + bias(id, "pases") * 4 + normal(random) * 2),
    psxg: Math.max(0, 0.55 * (conceded ?? against) + 0.5 * against + bias(id, "portero") * 0.12 + normal(random) * 0.15),
  });
  return {
    home: side(xh, edge, m.home.id, possession, territory, xa, m.away_goals),
    away: side(xa, -edge, m.away.id, 100 - possession, 100 - territory, xh, m.home_goals),
  };
}

export type TeamStats = Omit<Row, "expected"> & {
  /** Posicion en la tabla real. */
  rank: number;
  xg: number; xga: number; xgd: number; gDiff: number;
  xpts: number; ptsDiff: number;
  psxg: number; prevented: number;
  possession: number; ppda: number; fieldTilt: number; progressive: number;
  counter: number; setPieces: number;
};

export function advancedTable(matches: Match[]): TeamStats[] {
  const sums = new Map<number, SideMetrics & { xga: number }>();
  for (const m of matches.filter(isFinished)) {
    const metrics = matchMetrics(m);
    for (const [team, own, other] of [[m.home, metrics.home, metrics.away], [m.away, metrics.away, metrics.home]] as const) {
      const s = sums.get(team.id) ?? { xg: 0, xga: 0, possession: 0, fieldTilt: 0, ppda: 0, progressive: 0, psxg: 0 };
      s.xga += other.xg;
      for (const key of ["xg", "possession", "fieldTilt", "ppda", "progressive", "psxg"] as const) s[key] += own[key];
      sums.set(team.id, s);
    }
  }
  return leagueTable(matches).map(({ expected, ...row }, i) => {
    const s = sums.get(row.team.id);
    const mean = (n = 0) => round(n / (row.played || 1));
    // Se redondea antes de restar: asi las diferencias cuadran con lo que se ve.
    const [xg, xga, psxg, xpts] = [s?.xg ?? 0, s?.xga ?? 0, s?.psxg ?? 0, expected].map((n) => round(n));
    return {
      ...row, rank: i + 1, xg, xga, psxg, xpts,
      xgd: round(xg - xga), gDiff: round(row.goalsFor - xg), ptsDiff: round(row.points - xpts), prevented: round(psxg - row.goalsAgainst),
      possession: mean(s?.possession), ppda: mean(s?.ppda), fieldTilt: mean(s?.fieldTilt), progressive: mean(s?.progressive),
      counter: round(50 + bias(row.team.id, "contra") * 40), setPieces: round(50 + bias(row.team.id, "parado") * 40),
    };
  });
}

/** Por partido, redondeado, para que las restas sigan siendo exactas. */
export const per90 = (total: number, played: number) => (played ? round(total / played, 2) : 0);

/** Lugar en la liga de 0 (peor) a 99 (mejor). */
export function percentile<T>(rows: T[], row: T, value: (r: T) => number, lowerIsBetter = false) {
  if (rows.length < 2) return 50;
  const worse = rows.filter((r) => (lowerIsBetter ? value(r) > value(row) : value(r) < value(row))).length;
  return Math.round((worse / (rows.length - 1)) * 99);
}

export type Odd = { side: "home" | "draw" | "away"; p: number; price: number; ev: number };

/** SIMULADO. The Odds API no permite publicar sus cuotas, asi que estas son de ejemplo. */
export function simulatedOdds(m: Match): Odd[] | null {
  if (!m.forecast) return null;
  const random = seeded(`cuota-${m.id}`);
  return (["home", "draw", "away"] as const).map((side) => {
    const p = m.forecast![`p_${side}`];
    const price = Math.max(1.01, round(1 / (p * 1.05 * Math.exp(normal(random) * 0.06)), 2));
    return { side, p, price, ev: p * price - 1 };
  });
}

export const bestValue = (odds: Odd[] | null) =>
  odds?.filter((o) => o.ev > 0).sort((a, b) => b.ev - a.ev)[0] ?? null;
