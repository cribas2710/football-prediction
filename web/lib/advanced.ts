import { round } from "./random.ts";
import { isFinished, leagueTable, type Row } from "./stats.ts";
import type { Match, TeamMetrics, TeamRating } from "./types.ts";

export type TeamStats = Omit<Row, "expected"> & {
  /** Posicion en la tabla real. */
  rank: number;
  /** Fuerza de hoy: no sirve para analizar un partido ya jugado. */
  elo: number;
  /** Partidos con metricas avanzadas: llegan al dia siguiente. Sin ninguno, todas valen NaN y se ven como "–". */
  measured: number;
  /** Goles a favor en esos mismos partidos, para compararlos con el xG. */
  measuredGoals: number;
  xg: number; xga: number; xgd: number; gDiff: number;
  xpts: number; ptsDiff: number;
  psxg: number; prevented: number;
  possession: number; ppda: number; fieldTilt: number; progressive: number;
  counter: number; setPieces: number;
};

const ZERO = {
  measured: 0, goals: 0, conceded: 0, xg: 0, xga: 0, psxg: 0, possession: 0, tilt: 0,
  passes: 0, actions: 0, progressive: 0, counter: 0, setPieces: 0,
};

export function advancedTable(matches: Match[], metrics: TeamMetrics[], ratings: TeamRating[] = []): TeamStats[] {
  const elo = new Map(ratings.map((r) => [r.team_id, Math.round(r.elo)]));
  const byMatch = Map.groupBy(metrics, (m) => m.match_id);
  const sums = new Map<number, typeof ZERO>();
  for (const m of matches.filter(isFinished)) {
    const sides = byMatch.get(m.id) ?? [];
    for (const [team, goals, conceded] of [[m.home, m.home_goals, m.away_goals], [m.away, m.away_goals, m.home_goals]] as const) {
      const [own, rival] = [sides.find((s) => s.team_id === team.id), sides.find((s) => s.team_id !== team.id)];
      if (!own || !rival) continue;
      const s = sums.get(team.id) ?? { ...ZERO };
      s.measured += 1;
      s.goals += goals!;
      s.conceded += conceded!;
      s.xg += own.xg;
      s.xga += rival.xg;
      s.psxg += rival.xg_on_target;
      s.possession += own.possession;
      s.tilt += own.field_tilt;
      s.passes += own.opponent_passes;
      s.actions += own.defensive_actions;
      s.progressive += own.progressive_passes;
      s.counter += own.direct_attacks;
      s.setPieces += own.xg_set_piece;
      sums.set(team.id, s);
    }
  }
  return leagueTable(matches).map(({ expected, ...row }, i) => {
    const s = sums.get(row.team.id) ?? ZERO;
    const total = (n: number) => (s.measured ? round(n) : NaN);
    const mean = (n: number, digits = 1) => round(n / s.measured, digits); // 0 / 0 = NaN
    // Se redondea antes de restar: asi las diferencias cuadran con lo que se ve.
    const [xg, xga, psxg, xpts] = [total(s.xg), total(s.xga), total(s.psxg), round(expected)];
    return {
      ...row, rank: i + 1, elo: elo.get(row.team.id) ?? NaN, measured: s.measured, measuredGoals: s.goals, xg, xga, psxg, xpts,
      xgd: round(xg - xga), gDiff: round(s.goals - xg), ptsDiff: round(row.points - xpts), prevented: round(psxg - s.conceded),
      possession: mean(s.possession), fieldTilt: mean(s.tilt), progressive: mean(s.progressive),
      // Suma de la temporada: un partido extremo no la distorsiona como a la media.
      ppda: round(s.passes / s.actions),
      counter: mean(s.counter), setPieces: mean(s.setPieces, 2),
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
