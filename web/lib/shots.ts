/** Fila de `match_shots` (PitchAPI). Metros, con quien tira atacando hacia x = 105; y = 0 es su derecha. */
export type Shot = {
  match_id: number; number: number; team_id: number; minute: number; added: number | null;
  x: number; y: number; xg: number; own_goal: boolean;
  outcome: "goal" | "saved" | "blocked" | "missed" | "post"; body: string; situation: string;
  footballer: { name: string };
};
export type SideShot = Shot & { side: "home" | "away" };

export const OUTCOME: Record<Shot["outcome"], string> = { goal: "Gol", saved: "A puerta", blocked: "Bloqueado", missed: "Fuera", post: "Al palo" };
const BODY: Record<string, string> = { RightFoot: "pie derecho", LeftFoot: "pie izquierdo", Header: "de cabeza" };
const SITUATION: Record<string, string> = {
  FromCorner: "tras un córner", SetPiece: "a balón parado", ThrowInSetPiece: "tras un saque de banda", FastBreak: "al contraataque", FreeKick: "de falta", Penalty: "de penalti",
};

export const minuteOf = (s: Shot) => `${s.minute}${s.added ? `+${s.added}` : ""}'`;
export const describe = (s: Shot) => s.own_goal ? "Gol en propia puerta"
  : [OUTCOME[s.outcome], BODY[s.body], SITUATION[s.situation]].filter(Boolean).join(", ");

/** A que equipo beneficia: un gol en propia puerta cuenta para el rival de quien lo marca. */
export const sideOf = (s: Shot, home: number): "home" | "away" => ((s.team_id === home) !== s.own_goal ? "home" : "away");

/** Lugar en el campo visto desde arriba (105 x 68): el local ataca hacia la derecha y el visitante hacia la izquierda. */
export function place(s: SideShot) {
  const right = (s.side === "home") !== s.own_goal;
  return right ? { x: s.x, y: 68 - s.y } : { x: 105 - s.x, y: s.y };
}

/** Radio en metros: el area del circulo crece con el xG. */
export const radius = (xg: number) => 0.65 + 2.1 * Math.sqrt(xg);

export function summary(shots: SideShot[], side: "home" | "away") {
  const all = shots.filter((s) => s.side === side);
  const own = all.filter((s) => !s.own_goal);
  const xg = own.reduce((t, s) => t + s.xg, 0);
  return {
    goals: all.filter((s) => s.outcome === "goal").length, shots: own.length,
    onTarget: own.filter((s) => s.outcome === "goal" || s.outcome === "saved").length,
    xg, each: own.length ? xg / own.length : 0, inside: own.filter((s) => s.x >= 88.5 && Math.abs(s.y - 34) <= 20.16).length,
  };
}
