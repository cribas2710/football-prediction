import type { Photo } from "./photos.ts";

/** Fila de `match_players` (PitchAPI). x: de su porteria (0) a la rival (1). y: de su izquierda (0) a su derecha (1). */
export type PlayerLine = {
  match_id: number; team_id: number; number: number | null; starter: boolean; captain: boolean; x: number | null; y: number | null;
  played: boolean; minutes: number | null; assists: number | null; xa: number | null; goals: number; shots: number; xg: number;
  footballer: { id: string; name: string; player_code: number | null };
};
export type Sheet = { match_id: number; team_id: number; formation: string; coach: string | null };

/** Lo que llevaba el jugador antes del partido. `n`: minutos entre 90, solo de partidos con minutos conocidos. */
type Totals = { played: number; goals: number; n: number; xg: number; xa: number; shots: number };
export type Person = { id: string; name: string; number: number | null };
/** `follow`: id para seguirlo, si sabemos quien es. */
export type Starter = Person & { role: Role; x: number; y: number; captain: boolean; totals: Totals; follow: number | null; photo?: Photo };
export type Lineup = { team: string; matchId: number; formation: string; coach: string | null; starters: Starter[]; bench: Person[]; entered: Person[] };

type Role = "POR" | "LD" | "LI" | "DFC" | "CAD" | "CAI" | "MC" | "MD" | "MI" | "MCO" | "ED" | "EI" | "DC";
const side = (right: Role, left: Role, centre: Role, y: number, edge: number): Role => (y >= 1 - edge ? right : y <= edge ? left : centre);

/** Puesto segun el lugar que ocupa en el dibujo. */
export function roleAt(x: number, y: number): Role {
  if (x < 0.2) return "POR";
  if (x < 0.45) return side("LD", "LI", "DFC", y, 0.15);
  if (x < 0.55) return side("CAD", "CAI", "MC", y, 0.15);
  if (x < 0.65) return side("MD", "MI", "MC", y, 0.22);
  return side("ED", "EI", x < 0.8 ? "MCO" : "DC", y, 0.22);
}

/** Alineacion de `matchId`. En los totales solo entran los partidos de `before`. */
export function lineup(team: string, sheet: Sheet, lines: PlayerLine[], before: ReadonlySet<number>, who: (code: number) => { follow: number | null; photo?: Photo }): Lineup {
  const totals = new Map<string, Totals>();
  for (const l of lines) {
    if (!l.played || !before.has(l.match_id)) continue;
    const t = totals.get(l.footballer.id) ?? { played: 0, goals: 0, n: 0, xg: 0, xa: 0, shots: 0 };
    t.played += 1;
    t.goals += l.goals;
    if (l.minutes !== null) {
      t.n += l.minutes / 90;
      t.xg += l.xg;
      t.xa += l.xa ?? 0;
      t.shots += l.shots;
    }
    totals.set(l.footballer.id, t);
  }
  const own = lines.filter((l) => l.match_id === sheet.match_id);
  const person = (l: PlayerLine): Person => ({ id: l.footballer.id, name: l.footballer.name, number: l.number });
  const bench = own.filter((l) => !l.starter);
  return {
    team, matchId: sheet.match_id, formation: sheet.formation, coach: sheet.coach,
    starters: own.filter((l) => l.starter).map((l) => ({
      ...person(l), x: l.x! * 100, y: l.y! * 100, role: roleAt(l.x!, l.y!), captain: l.captain,
      totals: totals.get(l.footballer.id) ?? { played: 0, goals: 0, n: 0, xg: 0, xa: 0, shots: 0 },
      ...(l.footballer.player_code === null ? { follow: null } : who(l.footballer.player_code)),
    })).sort((a, b) => a.x - b.x || b.y - a.y),
    bench: bench.map(person), entered: bench.filter((l) => l.played).map(person),
  };
}

/** Media por 90 minutos de cada puesto en los 160 primeros partidos de 2026-27: [xG, xA, tiros]. */
const WIDE: Rates = [0.05, 0.08, 0.64], WING_BACK: Rates = [0.08, 0.08, 0.89], MIDDLE: Rates = [0.09, 0.07, 1.17], WINGER: Rates = [0.22, 0.15, 2.2];
type Rates = [xg: number, xa: number, shots: number];
const USUAL: Record<Role, Rates> = {
  POR: [0, 0.002, 0.003], DFC: [0.06, 0.03, 0.65], LD: WIDE, LI: WIDE, CAD: WING_BACK, CAI: WING_BACK, MC: [0.08, 0.09, 1.05],
  MD: MIDDLE, MI: MIDDLE, MCO: [0.26, 0.17, 2.25], ED: WINGER, EI: WINGER, DC: [0.45, 0.07, 2.55],
};
/** Partidos completos "de regalo" con la media del puesto: con pocos minutos manda el puesto y con muchos, el jugador. */
const PRIOR = 10;
const rate = (p: Starter, own: "xg" | "xa" | "shots", i: 0 | 1 | 2) => (p.totals[own] + PRIOR * USUAL[p.role][i]) / (p.totals.n + PRIOR);
export const goalWeight = (p: Starter) => rate(p, "xg", 0);
export const assistWeight = (p: Starter) => rate(p, "xa", 1);

/** De los mismos 160 partidos: los titulares marcan el 83% de los goles y dan asistencia en el 60%; juegan el 87% del tiempo, redondeando. */
const [GOALS, ASSISTS, TIME, MEAN_GOALS] = [0.83, 0.6, 0.87, 1.4];

/** Reparte los goles esperados del equipo segun las ocasiones (xG y xA) de cada titular. En prueba. */
export function contributions(xi: Lineup, lambda: number) {
  const sum = (w: (p: Starter) => number) => xi.starters.reduce((s, p) => s + w(p), 0) || 1;
  const [goals, assists] = [sum(goalWeight), sum(assistWeight)];
  return xi.starters.map((player) => ({
    player, team: xi.team,
    goal: 1 - Math.exp((-lambda * GOALS * goalWeight(player)) / goals),
    assist: 1 - Math.exp((-lambda * ASSISTS * assistWeight(player)) / assists),
    shot: 1 - Math.exp(-rate(player, "shots", 2) * TIME * Math.sqrt(lambda / MEAN_GOALS)),
  }));
}
export type Contribution = ReturnType<typeof contributions>[number];
