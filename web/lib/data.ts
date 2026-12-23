import "server-only";
import type { PlayerLine, Sheet } from "./lineup.ts";
import type { PlayerStats } from "./players.ts";
import type { Shot } from "./shots.ts";
import type { Match, Matrix, Probabilities, Team, TeamMetrics, TeamRating } from "./types.ts";

const COLUMNS =
  "id,matchday,kickoff_at,kickoff_precision,status,home_goals,away_goals," +
  "home:teams!matches_home_team_id_fkey(id,name),away:teams!matches_away_team_id_fkey(id,name)," +
  "season:seasons!inner(label,competition:competitions!inner(code,name))";
const FORECAST = "p_home,p_draw,p_away,p_over25,p_btts,lambda_home,lambda_away";

async function read<T>(path: string): Promise<T> {
  const { SUPABASE_URL: url, SUPABASE_KEY: key } = process.env;
  if (!url || !key) throw new Error("Faltan SUPABASE_URL o SUPABASE_KEY");
  const response = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key }, next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`Supabase respondió ${response.status}`);
  return response.json();
}

export async function getSeason(): Promise<Match[]> {
  const [latest] = await read<{ label: string }[]>(
    "seasons?select=label,competition:competitions!inner(code)&competition.code=eq.PL&order=label.desc&limit=1",
  );
  return read(
    `matches?select=${COLUMNS},forecast:forecasts(${FORECAST})&season.label=eq.${latest.label}` +
      "&season.competition.code=eq.PL&order=kickoff_at,id",
  );
}

/** Metricas avanzadas por equipo y partido (PitchAPI). Las guarda `futbol metrics`. */
export const getTeamMetrics = (season: string) => read<TeamMetrics[]>(
  "team_match_metrics?select=match_id,team_id,xg,xg_set_piece,xg_on_target,possession,field_tilt,opponent_passes,defensive_actions," +
    `progressive_passes,direct_attacks,match:matches!inner(season:seasons!inner(label))&match.season.label=eq.${season}&order=match_id,team_id`,
);

const inside = (matches: number[]) => `match_id=in.(${matches.join(",")})`;

/** Alineacion y cifras de cada jugador del equipo en esos partidos (PitchAPI). Por equipo no se llega al tope de 1000 filas. */
export const getPlayerLines = async (team: number, matches: number[]) => matches.length ? read<PlayerLine[]>(
  "match_players?select=match_id,team_id,number,starter,captain,x,y,played,minutes,assists,xa,goals,shots,xg,footballer:footballers(id,name,player_code)" +
    `&team_id=eq.${team}&${inside(matches)}&order=match_id,footballer_id`,
) : [];
export const getSheets = async (team: number, matches: number[]) => matches.length ? read<Sheet[]>(
  `match_lineups?select=match_id,team_id,formation,coach&team_id=eq.${team}&${inside(matches)}`,
) : [];
export const getShots = async (matches: number[]) => matches.length ? read<Shot[]>(
  "match_shots?select=match_id,number,team_id,minute,added,x,y,xg,own_goal,outcome,body,situation,footballer:footballers(name)" +
    `&${inside(matches)}&order=match_id,number`,
) : [];

/** Elo actual. Lo recalcula `futbol publish`. */
export const getTeamRatings = () => read<TeamRating[]>("team_ratings?select=team_id,elo");

/** Totales de la temporada por jugador (FPL-Core-Insights). Los guarda `futbol stats`. */
export const getPlayerStats = (season: string) => read<PlayerStats[]>(
  "player_stats?select=player_code,football_data_id,name,position,played,minutes,goals,penalties,assists,shots,shots_on_target," +
    `chances_created,xg,xa,through,team:teams!inner(name),season:seasons!inner(label)&season.label=eq.${season}&order=player_code`,
);

export async function getMatch(id: number) {
  const [match] = await read<(Match & { forecast: (Probabilities & { score_matrix: Matrix }) | null })[]>(
    `matches?select=${COLUMNS},forecast:forecasts(${FORECAST},score_matrix)&id=eq.${id}`,
  );
  return match ?? null;
}

/** Ultimos enfrentamientos entre dos equipos, en cualquier campo y division guardada. */
export async function getMeetings(a: number, b: number, before: string): Promise<Match[]> {
  const pair = (x: number, y: number) => `and(home_team_id.eq.${x},away_team_id.eq.${y})`;
  return read(
    `matches?select=${COLUMNS}&status=eq.finished&or=(${pair(a, b)},${pair(b, a)})` +
      `&kickoff_at=lt.${encodeURIComponent(before)}&order=kickoff_at.desc&limit=20`,
  );
}

type Live = Probabilities & { cutoff: "T-24h" | "T-1h"; created_at: string; match: Match };

/** Historial oficial: predicciones guardadas antes del partido. Usa la mas cercana al inicio. */
export async function getLiveHistory(): Promise<Match[]> {
  const rows = await read<Live[]>(
    `match_predictions?select=cutoff,created_at,${FORECAST},model:model_versions!inner(name),match:matches!inner(${COLUMNS})` +
      "&model.name=eq.poisson&match.status=eq.finished&order=created_at",
  );
  const last = new Map<number, Match>();
  for (const { match, ...forecast } of rows) last.set(match.id, { ...match, forecast });
  return [...last.values()];
}

export const teamsOf = (matches: Match[]): Team[] =>
  [...new Map(matches.flatMap((m) => [m.home, m.away]).map((t) => [t.id, t])).values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
