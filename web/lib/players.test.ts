import assert from "node:assert/strict";
import { test } from "node:test";
import { playerRows, teamGoals, type Scorer } from "./players.ts";
import type { Match } from "./types.ts";

const scorer = (id: number, goals: number, more: Partial<Scorer> = {}): Scorer =>
  ({ id, name: `J ${String(id).padStart(3, "0")}`, team: "A", position: "Offence", played: 10, goals, assists: null, penalties: null, ...more });

test("medias, parte de los goles del equipo y puesto en su club", () => {
  const rows = playerRows([scorer(1, 8, { assists: 2 }), scorer(2, 5), scorer(3, 5), scorer(4, 9, { team: "B" }), scorer(5, 1)], new Map([["A", 20]]));
  const by = new Map(rows.map((r) => [r.id, r]));
  assert.deepEqual([by.get(1)!.perGame, by.get(1)!.involvementPerGame, by.get(1)!.share], [0.8, 1, 0.4]);
  assert.deepEqual([1, 2, 3, 4, 5].map((id) => by.get(id)!.clubRank), [1, 2, 2, 1, 4]);
});

test("lo que falta es nulo, nunca cero ni infinito", () => {
  const [a] = playerRows([scorer(1, 3, { played: 0 })], new Map([["A", 0]]));
  assert.deepEqual([a.perGame, a.involvement, a.involvementPerGame, a.share, a.penalties], [null, null, null, null, null]);
});

test("se queda con 50; los empates van por asistencias, menos partidos y nombre", () => {
  const tied = [scorer(4, 3), scorer(3, 3, { played: 8 }), scorer(2, 3, { assists: 1 }), scorer(1, 3)];
  assert.deepEqual(playerRows(tied).map((r) => r.id), [2, 3, 1, 4]);
  const many = Array.from({ length: 100 }, (_, i) => scorer(i + 1, 3));
  assert.equal(playerRows(many).length, 50);
  assert.deepEqual(playerRows(many.toReversed()), playerRows(many));
});

test("goles por equipo hasta el dia en que se actualizaron los goleadores", () => {
  const match = (day: number, goals: [number, number] | null) => ({
    kickoff_at: `2026-12-${day}T20:00:00+00:00`, status: goals ? "finished" : "scheduled",
    home_goals: goals?.[0] ?? null, away_goals: goals?.[1] ?? null, home: { id: 1, name: "A" }, away: { id: 2, name: "B" },
  }) as Match;
  const goals = teamGoals([match(20, [2, 0]), match(22, [1, 1]), match(26, [5, 5]), match(27, null)], "2026-12-22");
  assert.deepEqual([goals.get("A"), goals.get("B")], [3, 1]);
});
