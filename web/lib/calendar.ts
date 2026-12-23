import { dayKey } from "./format.ts";

/** Agrupa los partidos por dia (en la zona del visitante) y por jornada, y dice cuales vienen ahora. */
export function calendar<M extends { kickoff_at: string; matchday: number | null }>(matches: M[], today: string, zone: string) {
  const dayOf = (m: M) => dayKey(m.kickoff_at, zone);
  const byDay = Map.groupBy(matches, dayOf);
  const days = [...byDay.keys()].sort();
  const byRound = Map.groupBy(matches.filter((m) => m.matchday !== null), (m) => m.matchday!);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);
  return {
    dayOf, byDay, days, byRound, rounds,
    nextDay: days.find((d) => d >= today) ?? days.at(-1) ?? today,
    // La jornada con el proximo partido en su fecha: un aplazado no la retrasa.
    nextRound: matches.find((m) => dayOf(m) >= today && m.matchday)?.matchday ?? rounds.at(-1) ?? 1,
  };
}
