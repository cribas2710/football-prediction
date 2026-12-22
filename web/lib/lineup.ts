import { clamp, round, seeded } from "./random.ts";
import type { Photo } from "./photos.ts";
import type { Scorer, SquadPlayer } from "./players.ts";

/** x: de la porteria propia (0) a la rival (100). y: de una banda (0) a la otra (100). */
type Slot = { role: string; number: number; line: string; x: number; y: number };
export type Starter = SquadPlayer & Slot & { rating: number; fitness: number; goals: number; assists: number; played: number; photo?: Photo };
export type Lineup = { team: string; formation: string; starters: Starter[]; bench: SquadPlayer[] };

const slot = (role: string, number: number, line: string, x: number, y: number): Slot => ({ role, number, line, x, y });
const BACK = [
  slot("POR", 1, "Goalkeeper", 6, 50),
  slot("LD", 2, "Defence", 27, 12), slot("DFC", 4, "Defence", 22, 37), slot("DFC", 5, "Defence", 22, 63), slot("LI", 3, "Defence", 27, 88),
];
const FORMATIONS: Record<string, Slot[]> = {
  "4-2-3-1": [...BACK,
    slot("MCD", 6, "Midfield", 45, 34), slot("MC", 8, "Midfield", 45, 66),
    slot("ED", 7, "Offence", 68, 14), slot("MCO", 10, "Midfield", 66, 50), slot("EI", 11, "Offence", 68, 86), slot("DC", 9, "Offence", 88, 50)],
  "4-3-3": [...BACK,
    slot("MC", 8, "Midfield", 52, 22), slot("MCD", 6, "Midfield", 46, 50), slot("MC", 10, "Midfield", 52, 78),
    slot("ED", 7, "Offence", 76, 15), slot("DC", 9, "Offence", 88, 50), slot("EI", 11, "Offence", 76, 85)],
};

/**
 * SIMULADO. Los jugadores son de la plantilla real, pero el once, el dibujo, el dorsal, la
 * valoracion y la condicion fisica no: no tenemos fuente de alineaciones.
 */
export function lineup(team: string, squad: SquadPlayer[], scorers: Scorer[]): Lineup {
  const random = seeded(`once-${team}`);
  const names = Object.keys(FORMATIONS);
  const formation = names[Math.floor(random() * names.length)];
  const stats = new Map(scorers.filter((s) => s.team === team).map((s) => [s.id, s]));
  // Primero quien mas ha jugado y marcado. Sin ese dato, los de ficha mas antigua: suelen ser del primer equipo.
  const ordered = [...squad].sort((a, b) => a.id - b.id)
    .map((p, i) => ({ p, weight: (stats.get(p.id)?.played ?? 0) + 3 * (stats.get(p.id)?.goals ?? 0) + 1 - i / squad.length }))
    .sort((a, b) => b.weight - a.weight).map(({ p }) => p);
  const used = new Set<number>();
  const take = (line: string) => {
    const player = ordered.find((p) => p.position === line && !used.has(p.id)) ?? ordered.find((p) => p.position !== "Goalkeeper" && !used.has(p.id));
    if (player) used.add(player.id);
    return player;
  };
  // El delantero centro se elige antes que los extremos para que sea el goleador.
  const slots = FORMATIONS[formation];
  const chosen = new Map([...slots].sort((a, b) => Number(b.role === "DC") - Number(a.role === "DC")).map((s) => [s, take(s.line)]));
  const starters = slots.flatMap((s) => {
    const p = chosen.get(s);
    if (!p) return [];
    const own = stats.get(p.id);
    return [{
      ...p, ...s, goals: own?.goals ?? 0, assists: own?.assists ?? 0, played: own?.played ?? 0, photo: own?.photo,
      rating: Math.round(clamp(73 + random() * 8 + (own?.goals ?? 0) * 0.7, 70, 91)), fitness: round(78 + random() * 20, 0),
    }];
  });
  return { team, formation, starters, bench: ordered.filter((p) => !used.has(p.id)).slice(0, 7) };
}

const PRIOR: Record<string, [goal: number, assist: number]> = {
  POR: [0, 0.05], DFC: [0.5, 0.2], LD: [0.3, 0.9], LI: [0.3, 0.9], MCD: [0.5, 0.7], MC: [0.9, 1.2],
  MCO: [1.6, 2], ED: [1.7, 1.6], EI: [1.7, 1.6], DC: [2.6, 0.9],
};
export const goalWeight = (p: Starter) => (p.role === "POR" ? 0 : p.goals + PRIOR[p.role][0]);
export const assistWeight = (p: Starter) => p.assists + PRIOR[p.role][1];

/** Reparte los goles esperados del equipo segun lo que ha marcado y asistido cada titular. */
export function contributions(xi: Lineup, lambda: number) {
  const sum = (w: (p: Starter) => number) => xi.starters.reduce((s, p) => s + w(p), 0) || 1;
  const [goals, assists] = [sum(goalWeight), sum(assistWeight)];
  // Un 10% de los goles se deja para los suplentes; tres de cada cuatro goles llevan asistencia.
  return xi.starters.map((player) => ({
    player, team: xi.team,
    goal: 1 - Math.exp((-lambda * 0.9 * goalWeight(player)) / goals),
    assist: 1 - Math.exp((-lambda * 0.9 * 0.75 * assistWeight(player)) / assists),
  }));
}
export type Contribution = ReturnType<typeof contributions>[number];
