import assert from "node:assert/strict";
import { test } from "node:test";
import { calibration, clearest, freeLabels, hitRate, leagueTable, meetings, runs, streak, trends } from "./stats.ts";
import { markets, topScores, simulate } from "./markets.ts";
import type { Match } from "./types.ts";

const A = { id: 1, name: "A" };
const B = { id: 2, name: "B" };
const p = { p_home: 0.5, p_draw: 0.3, p_away: 0.2, p_over25: 0.5, p_btts: 0.5, lambda_home: 1, lambda_away: 1 };
let day = 0;
const match = (home = A, away = B, goals: [number, number] | null = [2, 1]): Match => ({
  id: ++day, matchday: 1, kickoff_at: new Date(Date.UTC(2026, 8, day)).toISOString(), kickoff_precision: "time",
  status: goals ? "finished" : "scheduled", home_goals: goals?.[0] ?? null, away_goals: goals?.[1] ?? null,
  home, away, season: { label: "2026-27", competition: { code: "PL", name: "Premier League" } }, forecast: p,
});

test("la tabla suma puntos reales y esperados, y cuenta a quien no ha jugado", () => {
  const C = { id: 3, name: "C" };
  const [first, second, third] = leagueTable([match(), match(B, A, [0, 0]), match(C, A, null)]);
  assert.deepEqual([first.team.name, first.points, first.goalsFor, first.goalsAgainst], ["A", 4, 2, 1]);
  assert.equal(first.expected.toFixed(2), "2.70"); // 3·0.5+0.3 en casa, 3·0.2+0.3 fuera
  assert.deepEqual(first.form, ["W", "D"]);
  assert.deepEqual([second.points, third.played], [1, 0]);
});

test("empate a puntos: decide la diferencia de goles y luego los goles a favor", () => {
  const [C, D] = [{ id: 3, name: "C" }, { id: 4, name: "D" }];
  const rows = leagueTable([match(A, B, [1, 0]), match(C, D, [3, 0])]);
  assert.deepEqual(rows.map((r) => r.team.name), ["C", "A", "B", "D"]);
});

test("racha: cuenta desde el ultimo partido", () => {
  assert.deepEqual(streak(["L", "W", "W"]), { result: "W", length: 2 });
  assert.equal(streak([]), null);
});

test("enfrentamientos desde el punto de vista del local de hoy", () => {
  const h2h = meetings([match(A, B, [2, 1]), match(B, A, [3, 0]), match(A, B, [0, 0])], A.id);
  assert.deepEqual([h2h.wins, h2h.draws, h2h.losses], [1, 1, 1]);
  assert.deepEqual([h2h.over25, h2h.btts, h2h.goals], [2, 1, 2]);
});

test("las tendencias ordenan lo que mas se repite en ambos equipos", () => {
  const C = { id: 3, name: "C" };
  const season = [match(A, C, [2, 1]), match(C, A, [1, 1]), match(B, C, [1, 0]), match(C, B, [0, 2])];
  const list = trends(season, A, B);
  assert.equal(list[0].share, 1);
  assert.ok(list.every((t, i) => i === 0 || t.share <= list[i - 1].share));
  const scored = list.find((t) => t.key === "home-scores")!;
  assert.deepEqual([scored.count, scored.total], [2, 2]);
});

test("aciertos: el resultado mas probable ocurrio", () => {
  const rate = hitRate([match(A, B, [1, 0]), match(A, B, [0, 1])]);
  assert.deepEqual([rate.hits, rate.total], [1, 2]);
});

test("calibracion compara previsto y ocurrido por tramos", () => {
  const bins = calibration([match(A, B, [1, 0]), match(A, B, [0, 0])]);
  const half = bins.find((b) => b.count === 2 && b.predicted === 0.5)!;
  assert.equal(half.observed, 0.5);
});

const matrix = [
  [0.1, 0.1, 0],
  [0.3, 0.2, 0],
  [0.2, 0, 0.1],
];

test("todos los mercados salen de la matriz", () => {
  const all = Object.fromEntries(markets(matrix, "A", "B").flatMap((g) => g.items.map((i) => [`${g.name}|${i.name}`, i.p])));
  const close = (key: string, value: number) => assert.ok(Math.abs(all[key] - value) < 1e-9, `${key}: ${all[key]}`);
  close("Resultado|A", 0.5);
  close("Resultado|Empate", 0.4);
  close("Doble oportunidad|A o empate", 0.9);
  close("Empate no válido|A", 0.5 / 0.6);
  close("Ambos marcan|Sí", 0.3);
  close("Total de goles|Más de 1.5", 0.5);
  close("Total de goles|Menos de 2.5", 0.9);
  close("Portería a cero|A", 0.6);
  close("Portería a cero|B", 0.2);
});

test("marcadores mas probables", () => {
  assert.deepEqual(topScores(matrix, 2).map((s) => [s.home, s.away]), [[1, 0], [1, 1]]);
});

test("la simulacion se acerca a la matriz", () => {
  const random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const counts = simulate(matrix, 20000, random);
  assert.equal(counts.flat().reduce((a, b) => a + b, 0), 20000);
  assert.ok(Math.abs(counts[1][0] / 20000 - 0.3) < 0.015);
});

test("las etiquetas que chocarian se quitan y queda la primera", () => {
  const points = [{ x: 0, y: 0 }, { x: 0.05, y: 0.02 }, { x: 0.5, y: 0.5 }];
  assert.deepEqual(freeLabels(points, { x: [0, 1], y: [0, 1] }), [true, false, true]);
});

test("una etiqueta que taparia otra camiseta tampoco se pinta", () => {
  // La segunda camiseta queda justo debajo de la primera, donde iria su sigla.
  const points = [{ x: 0.5, y: 0.5 }, { x: 0.51, y: 0.44 }];
  assert.deepEqual(freeLabels(points, { x: [0, 1], y: [0, 1] }), [false, true]);
  assert.deepEqual(freeLabels(points, { x: [0, 1], y: [0, 1] }, { reversed: true }), [true, false]);
});

test("favoritos: solo partidos por jugar, de mas a menos claro y sin contar el empate", () => {
  const away = { ...match(A, B, null), forecast: { ...p, p_home: 0.1, p_draw: 0.2, p_away: 0.7 } };
  const even = { ...match(A, B, null), forecast: { ...p, p_home: 0.3, p_draw: 0.45, p_away: 0.25 } };
  const list = clearest([match(), even, away, { ...match(A, B, null), forecast: null }]);
  assert.deepEqual(list.map((f) => [f.match.id, f.side, f.p]), [[away.id, "away", 0.7], [even.id, "home", 0.3]]);
  assert.equal(clearest([even, away], 1).length, 1);
});

test("rachas en curso: ganando, sin perder y sin ganar, desde dos partidos", () => {
  const row = (id: number, form: ("W" | "D" | "L")[]) => ({ team: { id, name: `T${id}` }, form });
  const r = runs([row(1, ["L", "W", "W", "W"]), row(2, ["D", "D", "W"]), row(3, ["W", "L", "D"]), row(4, [])]);
  const show = (list: { row: { team: { id: number } }; length: number }[]) => list.map((x) => [x.row.team.id, x.length]);
  assert.deepEqual(show(r.winning), [[1, 3]]);
  assert.deepEqual(show(r.unbeaten), [[1, 3], [2, 3]]);
  assert.deepEqual(show(r.winless), [[3, 2]]);
});
