"use client";
import { useState } from "react";
import { per90, type TeamStats } from "@/lib/advanced";
import { note, type Metric } from "@/lib/data-source";
import { decimal, signed } from "@/lib/format";
import { sortRows, type Sort } from "@/lib/sorting";
import { DataTable, Delta, type TableColumn } from "./data-table";
import { Form, Panel, Segmented, TeamLink } from "./ui";

type Ranked = TeamStats & { pos: number };
type View = "real" | "expected";
const VIEWS = [["real", "Tabla real"], ["expected", "Tabla esperada"]] as const;

/** Pos sigue a la tabla elegida: puntos reales o puntos esperados. */
const ranked = (rows: TeamStats[], view: View): Ranked[] =>
  (view === "real" ? rows : rows.toSorted((a, b) => b.xpts - a.xpts || a.rank - b.rank)).map((r, i) => ({ ...r, pos: i + 1 }));

/** Marca las explicaciones de las columnas simuladas. */
const tell = (text: string, ...metrics: Metric[]) => [text, note(metrics) && `${note(metrics)}.`].filter(Boolean).join(" ");

const columnsFor = (each: boolean): Record<string, TableColumn<Ranked>> => {
  const scale = (n: number, r: Ranked) => (each ? per90(n, r.played) : n);
  const show = (n: number, r: Ranked, digits = 1) => decimal(scale(n, r), each ? 2 : digits);
  // Las metricas esperadas se reparten entre los partidos que las tienen.
  const expected = (n: number, r: Ranked) => (each && r.measured ? per90(n, r.measured) : n);
  const showExpected = (n: number, r: Ranked) => decimal(expected(n, r), each ? 2 : 1);
  const gap = (a: number, b: number, r: Ranked) => expected(a, r) - expected(b, r);
  const strong = "font-semibold";
  return {
    pos: { key: "pos", label: "Pos", name: "Posición", help: "Lugar en la tabla elegida.", lowerIsBetter: true, value: (r) => r.pos, cell: (r) => <span className="text-soft">{r.pos}</span>, className: "w-14 pl-3" },
    pj: { key: "pj", label: "PJ", name: "Partidos jugados", help: "Partidos terminados esta temporada.", value: (r) => r.played, cell: (r) => <span className="text-soft">{r.played}</span> },
    gf: { key: "gf", label: "GF", name: "Goles a favor", help: "Goles que ha marcado.", value: (r) => scale(r.goalsFor, r), cell: (r) => show(r.goalsFor, r, 0) },
    gc: { key: "gc", label: "GC", name: "Goles en contra", help: "Goles que ha recibido. Menos es mejor.", lowerIsBetter: true, value: (r) => scale(r.goalsAgainst, r), cell: (r) => show(r.goalsAgainst, r, 0) },
    dg: { key: "dg", label: "DG", name: "Diferencia de goles", help: "GF − GC.", value: (r) => r.goalsFor - r.goalsAgainst, cell: (r) => signed(r.goalsFor - r.goalsAgainst) },
    xg: { key: "xg", label: "xG", name: "Goles esperados", help: tell("Goles que se esperaban por la calidad de sus tiros.", "xg"), value: (r) => expected(r.xg, r), cell: (r) => showExpected(r.xg, r) },
    gxg: { key: "gxg", label: "G − xG", name: "Goles menos esperados", help: tell("GF − xG. Positivo: marca más de lo que genera.", "xg"), value: (r) => gap(r.measuredGoals, r.xg, r), cell: (r) => <Delta value={gap(r.measuredGoals, r.xg, r)} digits={each ? 2 : 1} /> },
    xga: { key: "xga", label: "xGA", name: "Goles esperados en contra", help: tell("xG que concede a sus rivales. Menos es mejor.", "xga"), lowerIsBetter: true, value: (r) => expected(r.xga, r), cell: (r) => showExpected(r.xga, r) },
    xgd: { key: "xgd", label: "xGD", name: "Diferencia de goles esperados", help: tell("xG − xGA.", "xg", "xga"), value: (r) => gap(r.xg, r.xga, r), cell: (r) => <Delta value={gap(r.xg, r.xga, r)} digits={each ? 2 : 1} /> },
    pts: { key: "pts", label: "Pts", name: "Puntos", help: "Victoria 3, empate 1, derrota 0.", value: (r) => r.points, cell: (r) => <span className={strong}>{r.points}</span> },
    xpts: { key: "xpts", label: "xPts", name: "Puntos esperados", help: tell("Puntos que daban las probabilidades de nuestro modelo antes de cada partido.", "xpts"), value: (r) => r.xpts, cell: (r) => <span className={strong}>{decimal(r.xpts)}</span> },
    dif: { key: "dif", label: "Dif.", name: "Diferencia de puntos", help: "Pts − xPts. Positivo: suma más de lo esperado.", value: (r) => r.ptsDiff, cell: (r) => <Delta value={r.ptsDiff} />, className: "pr-3" },
    elo: { key: "elo", label: "Elo", name: "Fuerza del equipo", help: "Nuestra puntuación con todos sus resultados de Premier y Championship. Sube al ganar, más si el rival es fuerte.", value: (r) => r.elo, cell: (r) => decimal(r.elo, 0) },
    possession: { key: "possession", label: "Posesión %", name: "Posesión media", help: tell("Parte del tiempo con el balón.", "possession"), value: (r) => r.possession, cell: (r) => `${decimal(r.possession)}%` },
    ppda: { key: "ppda", label: "PPDA", name: "Pases por acción defensiva", help: tell("Pases del rival por cada acción defensiva, lejos de la portería propia. Menos es más presión.", "ppda"), lowerIsBetter: true, value: (r) => r.ppda, cell: (r) => decimal(r.ppda) },
  };
};

const TEAM = { label: "Equipo", className: "min-w-36", cell: (r: Ranked) => <span className="font-medium"><TeamLink team={r.team} size={20} /></span> };

function useTable(rows: TeamStats[], columns: TableColumn<Ranked>[]) {
  const [view, setView] = useState<View>("real");
  const [sort, setSort] = useState<Sort>({ key: "pts", dir: "desc" });
  const list = ranked(rows, view);
  // Ordenar por los puntos de la tabla elegida respeta sus desempates.
  const main = view === "real" ? "pts" : "xpts";
  const sorted = sort.key === main ? (sort.dir === "desc" ? list : list.toReversed()) : sortRows(list, columns, sort);
  const change = (v: View) => { setView(v); setSort({ key: v === "real" ? "pts" : "xpts", dir: "desc" }); };
  return { sorted, sort, setSort, toggle: <Segmented label="Tabla" value={view} onChange={change} options={VIEWS} /> };
}

export function Standings({ rows, league }: { rows: TeamStats[]; league: string }) {
  const c = columnsFor(false);
  const columns = [c.pos, c.pj, c.gf, c.gc, c.dg, c.xg, c.pts, c.xpts, c.dif];
  const { sorted, sort, setSort, toggle } = useTable(rows, columns);
  const [all, setAll] = useState(false);
  return (
    <Panel title={`Clasificación — ${league}`} note={note(["xg"]) && "xG: datos simulados"} action={toggle}>
      <DataTable rows={all ? sorted : sorted.slice(0, 10)} columns={columns} lead={[TEAM, { label: "Últimos 5", className: "max-[1400px]:hidden", cell: (r) => <Form results={r.form} small /> }]} defaultKey="pos" sort={sort} onSort={setSort}
        rowKey={(r) => r.team.id} caption={`Clasificación de ${league}`} />
      {rows.length > 10 && (
        <button type="button" onClick={() => setAll(!all)} className="h-10 w-full border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">
          {all ? "Ver solo 10" : "Ver tabla completa"}
        </button>
      )}
    </Panel>
  );
}

export function AdvancedTable({ rows, league, each }: { rows: TeamStats[]; league: string; each: boolean }) {
  const c = columnsFor(each);
  const columns = [c.pos, c.pj, { ...c.gf, label: "G" }, c.xg, c.gxg, c.gc, c.xga, c.xgd, c.pts, c.xpts, { ...c.dif, className: undefined }, c.elo, c.possession, c.ppda];
  const { sorted, sort, setSort, toggle } = useTable(rows, columns);
  const simulated = note(["xg", "xga", "possession", "ppda"]);
  return (
    <Panel title={`Tabla de métricas avanzadas y esperadas — ${league}`} note={simulated && "xG, xGA, posesión y PPDA: datos simulados"} action={toggle}>
      <DataTable rows={sorted} columns={columns} lead={[TEAM]} defaultKey="pos" sort={sort} onSort={setSort} rowKey={(r) => r.team.id}
        tail={[{ label: "Últimos 5", className: "pr-4 pl-4", cell: (r) => <Form results={r.form} small /> }]}
        caption={`Métricas avanzadas de ${league}`} minWidth={1140} />
    </Panel>
  );
}
