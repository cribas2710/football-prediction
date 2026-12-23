import assert from "node:assert/strict";
import { test } from "node:test";
import { ageOn, playerRows, teamGoals, type PlayerStats } from "./players.ts";
import type { Match } from "./types.ts";

const player = (code: number, goals: number, more: Partial<PlayerStats> = {}): PlayerStats => ({
  player_code: code, football_data_id: code * 10, name: `J ${code}`, position: "Offence", team: { name: "A" }, played: 10, minutes: 900, goals,
  penalties: 0, assists: 0, shots: 20, shots_on_target: 9, chances_created: 5, xg: 1.5, xa: 0.5, through: "2026-12-21T20:00:00+00:00", ...more,
});

test("por 90 minutos, parte de los goles del equipo y puesto en su club", () => {
  const rows = playerRows([player(1, 8, { assists: 2, minutes: 720 }), player(2, 5), player(3, 5), player(4, 9, { team: { name: "B" } }), player(5, 1)], new Map([["A", 20]]));
  const by = new Map(rows.map((r) => [r.id / 10, r]));
  assert.deepEqual([by.get(1)!.goals90, by.get(1)!.involvement90, by.get(1)!.share], [1, 1.25, 0.4]);
  assert.deepEqual([1, 2, 3, 4, 5].map((id) => by.get(id)!.clubRank), [1, 2, 2, 1, 4]);
  assert.equal(by.get(4)!.share, null); // sin goles conocidos del equipo no se divide
});

test("los empates van por asistencias, menos minutos y nombre, sea cual sea el orden de entrada", () => {
  const tied = [player(4, 3), player(3, 3, { minutes: 800 }), player(2, 3, { assists: 1 }), player(1, 3)];
  assert.deepEqual(playerRows(tied, new Map()).map((r) => r.id), [20, 30, 10, 40]);
  assert.deepEqual(playerRows(tied.toReversed(), new Map()), playerRows(tied, new Map()));
});

test("sin ficha no hay foto ni datos personales, y su id no choca con otro", () => {
  const extra = () => ({ profile: { birth: "2000-12-22", height: 195, country: "Noruega" } });
  const [known, unknown] = playerRows([player(1, 2), player(2, 1, { football_data_id: null })], new Map(), extra);
  assert.deepEqual([known.id, known.age, known.height, known.country], [10, 25, 195, "Noruega"]);
  assert.deepEqual([unknown.id, unknown.age, unknown.country], [-2, null, null]);
});

test("la edad cambia el dia del cumpleaños", () => {
  assert.deepEqual([ageOn("2000-07-21", "2026-07-20"), ageOn("2000-07-21", "2026-07-21")], [25, 26]);
});

test("goles por equipo hasta el ultimo dia con datos de jugador", () => {
  const match = (day: number, goals: [number, number] | null) => ({
    kickoff_at: `2026-12-${day}T20:00:00+00:00`, status: goals ? "finished" : "scheduled",
    home_goals: goals?.[0] ?? null, away_goals: goals?.[1] ?? null, home: { id: 1, name: "A" }, away: { id: 2, name: "B" },
  }) as Match;
  const goals = teamGoals([match(20, [2, 0]), match(22, [1, 1]), match(26, [5, 5]), match(27, null)], "2026-12-22");
  assert.deepEqual([goals.get("A"), goals.get("B")], [3, 1]);
});
