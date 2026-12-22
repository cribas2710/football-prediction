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

/** Filas: goles del local. Columnas: goles del visitante. */
export type Matrix = number[][];
