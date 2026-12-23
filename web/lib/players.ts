import type { Photo } from "./photos.ts";
import { round, seeded } from "./random.ts";
import { isFinished } from "./stats.ts";
import type { Match } from "./types.ts";

export type Scorer = {
  id: number; name: string; team: string; position: string;
  played: number; goals: number; assists: number | null; penalties: number | null; photo?: Photo;
};
export type SquadPlayer = { id: number; name: string; position: string };
export type PlayerRow = Scorer & {
  xg: number; xa: number; involvement: number | null;
  perGame: number | null; involvementPerGame: number | null;
  /** Parte de los goles de su equipo, de 0 a 1. */
  share: number | null;
  /** Puesto entre los goleadores de su club. Con los mismos goles, el mismo puesto. */
  clubRank: number;
};

const over = (part: number | null, total: number | undefined) => (part === null || !total ? null : part / total);
const byGoals = (a: Scorer, b: Scorer) =>
  b.goals - a.goals || (b.assists ?? 0) - (a.assists ?? 0) || a.played - b.played || a.name.localeCompare(b.name) || a.id - b.id;

/** Los primeros goleadores. Goles, partidos y asistencias son reales. xG y xA son SIMULADOS (ver data-source.ts). */
export const playerRows = (scorers: Scorer[], goalsOf: Map<string, number> = new Map(), limit = 50): PlayerRow[] =>
  scorers.toSorted(byGoals).slice(0, limit).map((s) => {
    const random = seeded(`jugador-${s.id}`);
    const involvement = s.assists === null ? null : s.goals + s.assists;
    return {
      ...s,
      xg: round(Math.max(0.3, s.goals * (0.72 + random() * 0.5) + random() * 0.8)),
      xa: round(Math.max(0.1, (s.assists ?? 0) * (0.65 + random() * 0.5) + random() * 1.4)),
      involvement,
      perGame: over(s.goals, s.played),
      involvementPerGame: over(involvement, s.played),
      share: over(s.goals, goalsOf.get(s.team)),
      clubRank: 1 + scorers.filter((o) => o.team === s.team && o.goals > s.goals).length,
    };
  });

/** Goles de cada equipo hasta `until` (AAAA-MM-DD): el dia de los datos de goleadores, para que la proporcion cuadre. */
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
