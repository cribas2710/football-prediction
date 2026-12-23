import type { Photo } from "./photos.ts";
import { isFinished } from "./stats.ts";
import type { Match } from "./types.ts";

export type Scorer = {
  id: number; name: string; team: string; position: string;
  played: number; goals: number; assists: number | null; penalties: number | null; photo?: Photo;
};
export type SquadPlayer = { id: number; name: string; position: string };
/** Fila de la tabla `player_stats`. */
export type PlayerStats = {
  player_code: number; football_data_id: number | null; name: string; position: string; team: { name: string };
  played: number; minutes: number; goals: number; penalties: number; assists: number;
  shots: number; shots_on_target: number; chances_created: number; xg: number; xa: number;
  /** Inicio del ultimo partido incluido. */
  through: string;
};
/** De Wikidata. Lo genera `futbol profiles`. */
export type Profile = { birth: string | null; height: number | null; country: string | null };

export type PlayerRow = {
  id: number; name: string; team: string; position: string; photo?: Photo;
  age: number | null; height: number | null; country: string | null;
  played: number; minutes: number; goals: number; penalties: number; assists: number; involvement: number;
  shots: number; onTarget: number; chances: number; xg: number; xa: number;
  goals90: number; involvement90: number;
  /** Parte de los goles de su equipo, de 0 a 1. */
  share: number | null;
  /** Puesto entre los goleadores de su club. Con los mismos goles, el mismo puesto. */
  clubRank: number;
};

export function ageOn(birth: string, day: string) {
  const years = Number(day.slice(0, 4)) - Number(birth.slice(0, 4));
  return day.slice(5, 10) < birth.slice(5, 10) ? years - 1 : years;
}

const byGoals = (a: PlayerStats, b: PlayerStats) =>
  b.goals - a.goals || b.assists - a.assists || a.minutes - b.minutes || a.name.localeCompare(b.name) || a.player_code - b.player_code;

/** Todos los jugadores, del mas goleador al menos. Todo son datos reales. */
export const playerRows = (stats: PlayerStats[], goalsOf: Map<string, number>, extra: (id: number) => { photo?: Photo; profile?: Profile } = () => ({})): PlayerRow[] =>
  stats.toSorted(byGoals).map((s) => {
    const { photo, profile } = s.football_data_id === null ? {} : extra(s.football_data_id);
    const [team, involvement] = [s.team.name, s.goals + s.assists];
    const teamTotal = goalsOf.get(team);
    return {
      // Negativo: sin ficha de football-data.org, para no chocar con el id de otro jugador.
      id: s.football_data_id ?? -s.player_code, name: s.name, team, position: s.position, photo,
      age: profile?.birth ? ageOn(profile.birth, s.through) : null, height: profile?.height ?? null, country: profile?.country ?? null,
      played: s.played, minutes: s.minutes, goals: s.goals, penalties: s.penalties, assists: s.assists, involvement,
      shots: s.shots, onTarget: s.shots_on_target, chances: s.chances_created, xg: s.xg, xa: s.xa,
      goals90: (s.goals / s.minutes) * 90, involvement90: (involvement / s.minutes) * 90,
      share: teamTotal ? s.goals / teamTotal : null,
      clubRank: 1 + stats.filter((o) => o.team.name === team && o.goals > s.goals).length,
    };
  });

/** Goles de cada equipo hasta `until` (AAAA-MM-DD): el dia de los datos de jugador, para que la proporcion cuadre. */
export function teamGoals(matches: Match[], until: string) {
  const goals = new Map<string, number>();
  for (const m of matches) {
    if (!isFinished(m) || m.kickoff_at.slice(0, 10) > until) continue;
    goals.set(m.home.name, (goals.get(m.home.name) ?? 0) + m.home_goals!);
    goals.set(m.away.name, (goals.get(m.away.name) ?? 0) + m.away_goals!);
  }
  return goals;
}

const PARTICLES = new Set(["van", "von", "de", "da", "dos", "der", "den", "di", "el", "le", "la", "mac"]);

export function surname(name: string) {
  const words = name.split(" ");
  let start = words.length - 1;
  while (start > 1 && PARTICLES.has(words[start - 1].toLowerCase())) start--;
  return words.slice(start).join(" ");
}

export const initials = (name: string) => {
  const words = name.split(" ");
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
};

export const POSITION: Record<string, string> = { Goalkeeper: "POR", Defence: "DEF", Midfield: "MED", Offence: "DEL" };
export const POSITION_NAME: Record<string, string> = { Goalkeeper: "Portero", Defence: "Defensa", Midfield: "Centrocampista", Offence: "Delantero" };
