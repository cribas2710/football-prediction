import type { Photo } from "./photos.ts";
import { round, seeded } from "./random.ts";

export type Scorer = {
  id: number; name: string; team: string; position: string;
  played: number; goals: number; assists: number | null; penalties: number | null; photo?: Photo;
};
export type SquadPlayer = { id: number; name: string; position: string };
export type PlayerRow = Scorer & { xg: number; xa: number; involvement: number | null };

/** Goles, partidos y asistencias son reales. xG y xA son SIMULADOS (ver data-source.ts). */
export const playerRows = (scorers: Scorer[]): PlayerRow[] =>
  scorers.map((s) => {
    const random = seeded(`jugador-${s.id}`);
    return {
      ...s,
      xg: round(Math.max(0.3, s.goals * (0.72 + random() * 0.5) + random() * 0.8)),
      xa: round(Math.max(0.1, (s.assists ?? 0) * (0.65 + random() * 0.5) + random() * 1.4)),
      involvement: s.assists === null ? null : s.goals + s.assists,
    };
  });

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
