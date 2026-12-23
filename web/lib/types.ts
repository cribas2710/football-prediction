export type Team = { id: number; name: string };

export type Probabilities = {
  p_home: number;
  p_draw: number;
  p_away: number;
  p_over25: number;
  p_btts: number;
  lambda_home: number;
  lambda_away: number;
};

export type Match = {
  id: number;
  matchday: number | null;
  kickoff_at: string;
  kickoff_precision: "day" | "time";
  status: "scheduled" | "live" | "finished" | "postponed" | "suspended" | "cancelled";
  home_goals: number | null;
  away_goals: number | null;
  home: Team;
  away: Team;
  season: { label: string; competition: { code: string; name: string } };
  forecast: Probabilities | null;
};

/** Metricas avanzadas de un equipo en un partido (PitchAPI). */
export type TeamMetrics = {
  match_id: number; team_id: number;
  xg: number; xg_set_piece: number; xg_on_target: number;
  possession: number; field_tilt: number;
  opponent_passes: number; defensive_actions: number;
  progressive_passes: number; direct_attacks: number;
};

/** Fuerza actual de un equipo, segun nuestro Elo. */
export type TeamRating = { team_id: number; elo: number };

/** Filas: goles del local. Columnas: goles del visitante. */
export type Matrix = number[][];
