import assert from "node:assert/strict";
import { test } from "node:test";
import { advancedTable, percentile } from "./advanced.ts";
import { anySimulated, DATA_SOURCE_STATUS, note } from "./data-source.ts";
import { decimal, signed } from "./format.ts";
import { firstDirection, sortRows, type Column } from "./sorting.ts";
import { surname } from "./players.ts";
import { contributions, lineup, roleAt, type PlayerLine } from "./lineup.ts";
import { backtest, matchEvents, momentum, ratings, tacticalMatrix } from "./match-sim.ts";
import { seeded } from "./random.ts";
import { describe, minuteOf, place, sideOf, summary, type Shot } from "./shots.ts";
import type { Match, TeamMetrics } from "./types.ts";

const teams = [1, 2, 3, 4].map((id) => ({ id, name: `Club ${id}` }));
const f = { p_home: 0.5, p_draw: 0.3, p_away: 0.2, p_over25: 0.5, p_btts: 0.5, lambda_home: 1.8, lambda_away: 0.9 };
let id = 0;
const game = (h: number, a: number, goals: [number, number] | null = [2, 1]): Match => ({
  id: ++id, matchday: 1, kickoff_at: new Date(Date.UTC(2026, 8, id)).toISOString(), kickoff_precision: "time",
  status: goals ? "finished" : "scheduled", home_goals: goals?.[0] ?? null, away_goals: goals?.[1] ?? null,
  home: teams[h], away: teams[a], season: { label: "2026-27", competition: { code: "PL", name: "Premier League" } }, forecast: f,
});
const season = [game(0, 1), game(2, 3, [0, 0]), game(1, 2, [3, 1]), game(3, 0, [0, 4]), game(0, 2, null)];

const side = (match_id: number, team: number, xg: number, extra: Partial<TeamMetrics> = {}): TeamMetrics => ({
  match_id, team_id: team, xg, xg_set_piece: 0.25, xg_on_target: 1.1, possession: 50, field_tilt: 50,
  opponent_passes: 300, defensive_actions: 30, progressive_passes: 20, direct_attacks: 8, ...extra,
});
const metrics = season.slice(0, 4).flatMap((m, i) => [
  side(m.id, m.home.id, 1.23 + i, { possession: 60 }), side(m.id, m.away.id, 0.87, { possession: 40, opponent_passes: 100, defensive_actions: 20 }),
]);

test("las diferencias salen exactas de los valores que se muestran", () => {
  const rows = advancedTable(season, metrics);
  assert.equal(rows.length, 4);
  for (const r of rows) {
    for (const v of [r.xg, r.xga, r.xpts]) assert.equal(v, Number(v.toFixed(1)));
    assert.equal(r.measured, r.played);
    assert.equal(r.gDiff.toFixed(1), (r.goalsFor - r.xg).toFixed(1));
    assert.equal(r.xgd.toFixed(1), (r.xg - r.xga).toFixed(1));
    assert.equal(r.ptsDiff.toFixed(1), (r.points - r.xpts).toFixed(1));
    assert.equal(r.prevented.toFixed(1), (r.psxg - r.goalsAgainst).toFixed(1));
  }
});

test("el xGA es el xG del rival y el PPDA suma la temporada", () => {
  const club1 = advancedTable(season, metrics).find((r) => r.team.id === 1)!; // casa en el primero, fuera en el cuarto
  assert.deepEqual([club1.xg, club1.xga], [2.1, 5.1]);
  assert.equal(club1.possession, 50);
  assert.equal(club1.ppda, 8); // (300 + 100) / (30 + 20), no la media de 10 y 5
});

test("un partido sin metricas no cuenta como cero", () => {
  const rows = advancedTable(season, metrics.filter((m) => m.match_id !== season[0].id));
  const club1 = rows.find((r) => r.team.id === 1)!;
  assert.deepEqual([club1.played, club1.measured, club1.measuredGoals], [2, 1, 4]);
  assert.equal(club1.gDiff, 3.1); // solo los 4 goles del partido medido
  const none = advancedTable(season, [])[0];
  assert.ok(Number.isNaN(none.xg) && Number.isNaN(none.ppda));
  assert.deepEqual([decimal(none.xg), signed(none.gDiff, 1)], ["–", "–"]);
});

test("el Elo es el de cada equipo, y falta si no se conoce", () => {
  const rows = advancedTable(season, metrics, [{ team_id: 1, elo: 1612.6 }]);
  assert.equal(rows.find((r) => r.team.id === 1)!.elo, 1613);
  assert.ok(Number.isNaN(rows.find((r) => r.team.id === 2)!.elo));
});

test("percentil: el mejor 99, el peor 0, y en PPDA gana el menor", () => {
  const rows = [{ v: 8 }, { v: 10 }, { v: 12 }];
  assert.deepEqual(rows.map((r) => percentile(rows, r, (x) => x.v, true)), [99, 50, 0]);
  assert.deepEqual(rows.map((r) => percentile(rows, r, (x) => x.v)), [0, 50, 99]);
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
  const holes = list.map((r) => ({ ...r, a: r.a ?? NaN }));
  assert.equal(sortRows(holes, columns, { key: "a", dir: "asc" }).at(-1)!.n, "x");
});

test("apellido corto para el campo", () => {
  assert.deepEqual(["Erling Haaland", "Virgil van Dijk", "Alysson", "Dominic Calvert-Lewin"].map(surname),
    ["Haaland", "van Dijk", "Alysson", "Calvert-Lewin"]);
});

const line = (match_id: number, n: number, extra: Partial<PlayerLine> = {}): PlayerLine => ({
  match_id, team_id: 1, number: n, starter: n <= 11, captain: n === 2, x: n === 1 ? 0.1 : n === 11 ? 0.87 : 0.29, y: 0.5,
  played: n <= 12, minutes: n <= 11 ? 90 : n === 12 ? 10 : null, assists: 0, xa: 0.05, goals: 0, shots: 1, xg: 0.1,
  footballer: { id: `p${n}`, name: `P ${n}`, player_code: n === 3 ? null : n }, ...extra,
});
const lines = [1, 2, 3].flatMap((m) => Array.from({ length: 13 }, (_, i) => line(m, i + 1, i === 9 ? { goals: 1, xg: 0.9 } : {})));
const xiOf = (team: string) => lineup(team, { match_id: 3, team_id: 1, formation: "4-3-3", coach: null }, lines, new Set([1, 2]), (code) => ({ follow: code * 10 }));

test("alineacion: once del partido y totales solo de los partidos anteriores", () => {
  const xi = xiOf("Club 1");
  assert.deepEqual([xi.starters.length, xi.bench.length, xi.entered.map((p) => p.id)], [11, 2, ["p12"]]);
  const scorer = xi.starters.find((p) => p.id === "p10")!;
  assert.deepEqual([scorer.totals.goals, scorer.totals.played, scorer.totals.n, scorer.follow], [2, 2, 2, 100]);
  assert.equal(xi.starters.find((p) => p.id === "p3")!.follow, null); // sin identificar: no se adivina
});

test("un partido sin minutos conocidos cuenta como jugado, pero no en las medias", () => {
  const some = lines.map((l) => (l.match_id === 1 ? { ...l, minutes: null } : l));
  const xi = lineup("Club 1", { match_id: 3, team_id: 1, formation: "4-3-3", coach: null }, some, new Set([1, 2]), () => ({ follow: 1 }));
  const { totals } = xi.starters.find((p) => p.id === "p10")!;
  assert.deepEqual([totals.played, totals.goals, totals.n, totals.xg], [2, 2, 1, 0.9]);
});

test("puesto segun el lugar en el dibujo", () => {
  assert.deepEqual([[0.1, 0.5], [0.29, 0.88], [0.29, 0.79], [0.29, 0.13], [0.49, 0.88], [0.49, 0.3], [0.68, 0.16], [0.68, 0.7], [0.87, 0.5]].map(([x, y]) => roleAt(x, y)),
    ["POR", "LD", "DFC", "LI", "CAD", "MC", "EI", "MCO", "DC"]);
});

test("reparto de goles: quien tiene mas ocasiones, mas probabilidad, y mas goles del equipo la suben", () => {
  const [low, high] = [1, 2].map((lambda) => contributions(xiOf("Club 1"), lambda));
  const of = (list: typeof low, id: string) => list.find((c) => c.player.id === id)!;
  assert.ok(of(low, "p10").goal > of(low, "p4").goal);
  assert.ok(of(high, "p10").goal > of(low, "p10").goal && of(high, "p10").shot > of(low, "p10").shot);
  assert.equal(of(low, "p1").goal < 0.02, true);
  // La suma de goles esperados de los titulares es el 83% de los del equipo.
  assert.ok(Math.abs(low.reduce((t, c) => t - Math.log(1 - c.goal), 0) - 0.83) < 1e-9);
});

const shot = (extra: Partial<Shot> = {}): Shot => ({
  match_id: 1, number: 1, team_id: 1, minute: 45, added: 2, x: 100, y: 20, xg: 0.25, own_goal: false, outcome: "goal", body: "Header", situation: "FromCorner",
  footballer: { name: "P 9" }, ...extra,
});
test("mapa de tiros: cada equipo ataca hacia su lado y la propia puerta cuenta para el rival", () => {
  const list = [shot(), shot({ team_id: 2, outcome: "saved" }), shot({ team_id: 2, x: 3, y: 30, xg: 0, own_goal: true })].map((s) => ({ ...s, side: sideOf(s, 1) }));
  assert.deepEqual(list.map((s) => s.side), ["home", "away", "home"]);
  assert.deepEqual(list.map(place), [{ x: 100, y: 48 }, { x: 5, y: 20 }, { x: 102, y: 30 }]);
  const [h, a] = [summary(list, "home"), summary(list, "away")];
  assert.deepEqual([h.goals, h.shots, h.onTarget, h.xg, h.inside], [2, 1, 1, 0.25, 1]);
  assert.deepEqual([a.goals, a.shots, a.onTarget], [0, 1, 1]);
  assert.deepEqual([minuteOf(list[0]), describe(list[0])], ["45+2'", "Gol, de cabeza, tras un córner"]);
});

test("el partido simulado respeta el marcador y los eventos caben en 90 minutos", () => {
  const xi = [xiOf("Club 1"), xiOf("Club 2")] as const;
  const events = matchEvents(xi, { home: 2, away: 1 }, seeded("x"));
  const goals = (side: string) => events.filter((e) => e.type === "goal" && e.side === side).length;
  assert.deepEqual([goals("home"), goals("away")], [2, 1]);
  assert.ok(events.every((e, i) => e.minute >= 1 && e.minute <= 90 && (i === 0 || events[i - 1].minute <= e.minute)));
  assert.ok(events.every((e) => e.type !== "goal" || e.player.role !== "POR"));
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
