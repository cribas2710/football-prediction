import assert from "node:assert/strict";
import { test } from "node:test";
import { advancedTable, matchMetrics, percentile, simulatedOdds } from "./advanced.ts";
import { anySimulated, DATA_SOURCE_STATUS, note } from "./data-source.ts";
import { firstDirection, sortRows, type Column } from "./sorting.ts";
import { playerRows, surname } from "./players.ts";
import { lineup } from "./lineup.ts";
import { backtest, matchEvents, momentum, ratings, tacticalMatrix } from "./match-sim.ts";
import { seeded } from "./random.ts";
import type { Match } from "./types.ts";

const teams = [1, 2, 3, 4].map((id) => ({ id, name: `Club ${id}` }));
const f = { p_home: 0.5, p_draw: 0.3, p_away: 0.2, p_over25: 0.5, p_btts: 0.5, lambda_home: 1.8, lambda_away: 0.9 };
let id = 0;
const game = (h: number, a: number, goals: [number, number] | null = [2, 1]): Match => ({
  id: ++id, matchday: 1, kickoff_at: new Date(Date.UTC(2026, 8, id)).toISOString(), kickoff_precision: "time",
  status: goals ? "finished" : "scheduled", home_goals: goals?.[0] ?? null, away_goals: goals?.[1] ?? null,
  home: teams[h], away: teams[a], season: { label: "2026-27", competition: { code: "PL", name: "Premier League" } }, forecast: f,
});
const season = [game(0, 1), game(2, 3, [0, 0]), game(1, 2, [3, 1]), game(3, 0, [0, 4]), game(0, 2, null)];

test("las metricas simuladas no cambian al recargar y cuadran entre rivales", () => {
  const m = matchMetrics(season[0]);
  assert.deepEqual(m, matchMetrics(season[0]));
  assert.ok(Math.abs(m.home.possession + m.away.possession - 100) < 1e-9);
  assert.ok(Math.abs(m.home.fieldTilt + m.away.fieldTilt - 100) < 1e-9);
});

test("las diferencias salen exactas de los valores que se muestran", () => {
  const rows = advancedTable(season);
  assert.equal(rows.length, 4);
  for (const r of rows) {
    for (const v of [r.xg, r.xga, r.xpts]) assert.equal(v, Number(v.toFixed(1)));
    assert.equal(r.gDiff.toFixed(1), (r.goalsFor - r.xg).toFixed(1));
    assert.equal(r.xgd.toFixed(1), (r.xg - r.xga).toFixed(1));
    assert.equal(r.ptsDiff.toFixed(1), (r.points - r.xpts).toFixed(1));
    assert.equal(r.prevented.toFixed(1), (r.psxg - r.goalsAgainst).toFixed(1));
  }
  const sum = (k: "xg" | "xga") => rows.reduce((s, r) => s + r[k], 0);
  assert.ok(Math.abs(sum("xg") - sum("xga")) < 0.5);
});

test("percentil: el mejor 99, el peor 0, y en PPDA gana el menor", () => {
  const rows = [{ v: 8 }, { v: 10 }, { v: 12 }];
  assert.deepEqual(rows.map((r) => percentile(rows, r, (x) => x.v, true)), [99, 50, 0]);
  assert.deepEqual(rows.map((r) => percentile(rows, r, (x) => x.v)), [0, 50, 99]);
});

test("cuotas simuladas: valor esperado coherente con la probabilidad", () => {
  const odds = simulatedOdds(season[4])!;
  assert.equal(odds.length, 3);
  for (const o of odds) assert.ok(o.price > 1 && Math.abs(o.ev - (o.p * o.price - 1)) < 1e-9);
  assert.equal(simulatedOdds({ ...season[4], forecast: null }), null);
});

test("los avisos de datos simulados dependen de la bandera", () => {
  assert.equal(anySimulated(["cleanSheets", "over25"]), false);
  assert.equal(note(["btts"]), "");
  assert.equal(anySimulated(["xg"]), DATA_SOURCE_STATUS.xg.isSimulated);
  assert.equal(note(["xg"]).includes("Datos simulados"), DATA_SOURCE_STATUS.xg.isSimulated);
});

type R = { n: string; gf: number; gc: number; a: number | null };
const columns: Column<R>[] = [
  { key: "gf", label: "GF", value: (r) => r.gf },
  { key: "gc", label: "GC", value: (r) => r.gc, lowerIsBetter: true },
  { key: "a", label: "A", value: (r) => r.a },
];
const list: R[] = [{ n: "x", gf: 1, gc: 5, a: null }, { n: "y", gf: 3, gc: 2, a: 1 }, { n: "z", gf: 2, gc: 9, a: 4 }];

test("primer clic: de mejor a peor, tambien cuando menos es mejor", () => {
  assert.deepEqual(columns.map(firstDirection), ["desc", "asc", "desc"]);
  const order = (key: string, dir: "asc" | "desc") => sortRows(list, columns, { key, dir }).map((r) => r.n).join("");
  assert.equal(order("gf", "desc"), "yzx");
  assert.equal(order("gc", "asc"), "yxz");
});

test("lo que falta va al final en los dos sentidos", () => {
  for (const dir of ["asc", "desc"] as const) assert.equal(sortRows(list, columns, { key: "a", dir }).at(-1)!.n, "x");
});

test("jugadores: sin asistencias conocidas no se inventa el total", () => {
  const base = { id: 7, name: "Erling Haaland", team: "Manchester City", position: "Offence", played: 16, goals: 15, penalties: 1 };
  const [b, a] = playerRows([{ ...base, assists: null }, { ...base, id: 8, assists: 3 }]);
  assert.deepEqual([a.assists, a.involvement, b.involvement], [null, null, 18]);
  assert.deepEqual(playerRows([{ ...base, assists: null }]), [a]);
});

test("apellido corto para el campo", () => {
  assert.deepEqual(["Erling Haaland", "Virgil van Dijk", "Alysson", "Dominic Calvert-Lewin"].map(surname),
    ["Haaland", "van Dijk", "Alysson", "Calvert-Lewin"]);
});

const squad = [
  ...Array.from({ length: 3 }, (_, i) => ({ id: i, name: `P ${i}`, position: "Goalkeeper" })),
  ...Array.from({ length: 7 }, (_, i) => ({ id: 10 + i, name: `D ${i}`, position: "Defence" })),
  ...Array.from({ length: 6 }, (_, i) => ({ id: 20 + i, name: `M ${i}`, position: "Midfield" })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: 30 + i, name: `F ${i}`, position: "Offence" })),
];
const scorers = [{ id: 34, name: "F 4", team: "Club 1", position: "Offence", played: 16, goals: 9, assists: 2, penalties: null }];

test("alineacion: once distintos, un portero y el goleador dentro", () => {
  const xi = lineup("Club 1", squad, scorers);
  assert.equal(xi.starters.length, 11);
  assert.equal(new Set(xi.starters.map((p) => p.id)).size, 11);
  assert.equal(xi.starters.filter((p) => p.position === "Goalkeeper").length, 1);
  assert.ok(xi.starters.some((p) => p.id === 34));
  assert.ok(xi.bench.every((b) => !xi.starters.some((s) => s.id === b.id)));
});

test("el partido simulado respeta el marcador y los eventos caben en 90 minutos", () => {
  const xi = [lineup("Club 1", squad, scorers), lineup("Club 2", squad, [])] as const;
  const events = matchEvents(xi, { home: 2, away: 1 }, seeded("x"));
  const goals = (side: string) => events.filter((e) => e.type === "goal" && e.side === side).length;
  assert.deepEqual([goals("home"), goals("away")], [2, 1]);
  assert.ok(events.every((e, i) => e.minute >= 1 && e.minute <= 90 && (i === 0 || events[i - 1].minute <= e.minute)));
  assert.ok(events.every((e) => e.type !== "goal" || e.player.position !== "Goalkeeper"));
  const marks = ratings(xi, events, { home: 2, away: 1 }, seeded("y"));
  assert.equal(marks.size, 22);
  assert.ok([...marks.values()].every((n) => n >= 4 && n <= 10));
  assert.equal(momentum(events, 1.5, 1, seeded("z")).length, 91);
});

test("el ajuste tactico neutro no cambia el resultado y atacar sube los goles", () => {
  const total = (m: number[][]) => m.flat().reduce((a, b) => a + b, 0);
  const goals = (m: number[][]) => m.reduce((s, row, h) => s + h * row.reduce((a, b) => a + b, 0), 0);
  const [same, attack] = [tacticalMatrix(1.5, 1, "balanced", "balanced"), tacticalMatrix(1.5, 1, "attack", "balanced")];
  assert.ok(Math.abs(total(same) - 1) < 1e-9);
  assert.ok(Math.abs(goals(same) - 1.5) < 0.01);
  assert.ok(goals(attack) > goals(same));
});

test("acierto del modelo por equipo, con datos reales", () => {
  const b = backtest(season, 1);
  assert.deepEqual([b.total, b.hits], [2, 1]); // gana en casa (acierto) y gana fuera siendo segunda opcion (fallo)
  assert.equal(b.last[0].real, "0-4");
  assert.deepEqual([b.last[0].hit, b.last[1].predicted], [false, "1-0"]);
});

test("el marcador previsto nunca contradice al favorito", () => {
  // Goles esperados 1.2 y 1.6: el marcador mas probable es 1-1, pero el favorito es el visitante.
  const close = { ...game(0, 1, [0, 1]), forecast: { ...f, p_home: 0.28, p_draw: 0.26, p_away: 0.46, lambda_home: 1.2, lambda_away: 1.6 } };
  const [g] = backtest([close], 1).last;
  assert.deepEqual([g.predicted, g.hit, g.exact], ["0-1", true, true]);
});
