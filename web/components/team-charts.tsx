"use client";
import { useState, type ReactNode } from "react";
import { per90, type TeamStats } from "@/lib/advanced";
import { note } from "@/lib/data-source";
import { decimal, percent, signed } from "@/lib/format";
import { Plot, type Point } from "./scatter";
import { Panel, Segmented, TeamLink } from "./ui";

type Props = { rows: TeamStats[] };

const range = (values: number[], pad: number, step: number, floor = 0): [number, number] => [
  Math.max(floor, Math.floor((Math.min(...values) - pad) / step + 1e-9) * step), Math.ceil((Math.max(...values) + pad) / step - 1e-9) * step,
];
const steps = ([from, to]: [number, number], step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const mean = (values: number[]) => values.reduce((s, v) => s + v, 0) / values.length;
const points = (rows: TeamStats[], x: (r: TeamStats) => number, y: (r: TeamStats) => number, detail: (r: TeamStats) => string): Point[] =>
  rows.map((r) => ({ x: x(r), y: y(r), name: r.team.name, team: r.team.name, detail: detail(r) }));
const join = (...parts: string[]) => parts.filter(Boolean).join(" • ");

/** `mode` fijo en la portada; en Estadisticas se puede elegir. Eje vertical invertido: arriba, quien recibe menos. */
export function AttackDefence({ rows, choose = false, wide = choose }: Props & { choose?: boolean; wide?: boolean }) {
  const [mode, setMode] = useState<"expected" | "real">(choose ? "expected" : "real");
  const expected = mode === "expected";
  const attack = (r: TeamStats) => expected ? per90(r.xg, r.measured) : per90(r.goalsFor, r.played);
  const defence = (r: TeamStats) => expected ? per90(r.xga, r.measured) : per90(r.goalsAgainst, r.played);
  const [x, y] = [range(rows.map(attack), 0.1, 0.4), range(rows.map(defence), 0.1, 0.4)];
  return (
    <Panel title={choose ? `Ataque y defensa (${expected ? "xG vs xGA" : "goles"} por partido)` : "Ataque y defensa"} note={expected ? note(["xg", "xga"]) : "Arriba a la derecha, los mejores"}
      action={choose && <Segmented label="Datos" value={mode} onChange={setMode} options={[["expected", "Esperado"], ["real", "Real"]]} />}>
      <Plot x={expected ? "xG a favor por 90'" : "Goles a favor por partido"} y={expected ? "xGA en contra por 90' (arriba, menos)" : "Goles recibidos por partido (arriba, menos)"}
        reversed wide={wide} domain={{ x, y }} ticks={{ x: steps(x, 0.4), y: steps(y, 0.4) }} middle={{ x: mean(rows.map(attack)), y: mean(rows.map(defence)) }}
        corners={wide ? { topLeft: "DEFENSIVO", topRight: "ÉLITE", bottomLeft: "BAJO RENDIMIENTO", bottomRight: "ATACANTE" } : {}}
        points={points(rows, attack, defence, (r) => expected ? `${decimal(attack(r), 2)} xG • ${decimal(defence(r), 2)} xGA` : `${decimal(attack(r), 2)} a favor • ${decimal(defence(r), 2)} en contra`)} />
    </Panel>
  );
}

export function PointsChart({ rows, title = "Puntos reales y esperados", wide }: Props & { title?: string; wide?: boolean }) {
  const domain = range(rows.flatMap((r) => [r.points, r.xpts]), 1, 10);
  const ticks = steps(domain, 10);
  return (
    <Panel title={title} note={join("Línea: sumar justo lo esperado", note(["xpts"]))}>
      <Plot wide={wide} x="Puntos esperados (xPts)" y="Puntos reales" diagonal format="whole" domain={{ x: domain, y: domain }} ticks={{ x: ticks, y: ticks }}
        points={points(rows, (r) => r.xpts, (r) => r.points, (r) => `${r.points} Pts • ${decimal(r.xpts)} xPts • Dif. ${signed(r.ptsDiff, 1)}`)} />
    </Panel>
  );
}

export function GoalsChart({ rows, each = false, title = "Goles reales vs goles esperados (xG)", wide = true }: Props & { each?: boolean; title?: string; wide?: boolean }) {
  const scale = (n: number, r: TeamStats) => (each ? per90(n, r.measured) : n);
  const digits = each ? 2 : 1;
  const step = each ? 0.5 : 10;
  const domain = range(rows.flatMap((r) => [scale(r.measuredGoals, r), scale(r.xg, r)]), each ? 0.05 : 1, step);
  const ticks = steps(domain, step);
  return (
    <Panel title={title} note={join(wide ? "Línea: marcar justo lo esperado" : "Línea: lo esperado", note(["xg"]))}>
      <Plot wide={wide} x={each ? "xG por 90'" : "Goles esperados (xG)"} y={each ? "Goles por 90'" : "Goles anotados"} diagonal format={each ? "number" : "whole"}
        domain={{ x: domain, y: domain }} ticks={{ x: ticks, y: ticks }} corners={wide ? { topLeft: "Eficacia / Sobrerrendimiento", bottomRight: "Baja definición / Mala suerte" } : {}}
        points={points(rows, (r) => scale(r.xg, r), (r) => scale(r.measuredGoals, r), (r) =>
          `${decimal(scale(r.measuredGoals, r), each ? 2 : 0)} goles • ${decimal(scale(r.xg, r), digits)} xG • Dif. ${signed(scale(r.measuredGoals, r) - scale(r.xg, r), digits)}`)} />
    </Panel>
  );
}

export function PressureChart({ rows, title = "Intensidad de presión (PPDA vs Field Tilt)", wide = true }: Props & { title?: string; wide?: boolean }) {
  const [x, y] = [range(rows.map((r) => r.fieldTilt), 1, 5), range(rows.map((r) => r.ppda), 1, 1)];
  return (
    <Panel title={title} note={note(["ppda", "fieldTilt"])}>
      <Plot wide={wide} x="Field Tilt (% de pases en el último tercio)" y="PPDA (arriba, menos: más presión)" reversed format="whole" domain={{ x, y }} ticks={{ x: steps(x, 5), y: steps(y, 1) }}
        middle={{ x: mean(rows.map((r) => r.fieldTilt)), y: mean(rows.map((r) => r.ppda)) }}
        corners={wide ? { topRight: "Presión asfixiante y dominio", bottomLeft: "Bloque bajo / Pasivo" } : {}}
        points={points(rows, (r) => r.fieldTilt, (r) => r.ppda, (r) => `${decimal(r.ppda)} PPDA • ${decimal(r.fieldTilt)}% Field Tilt`)} />
    </Panel>
  );
}

const recent = (r: TeamStats) => r.form.slice(-5).reduce((s, x) => s + (x === "W" ? 3 : x === "D" ? 1 : 0), 0);

type Spec = { title: string; note?: string; value: (r: TeamStats) => number; show: (n: number) => string; lowest?: boolean; delta?: boolean; relative?: boolean };
export const RANKINGS = {
  elo: { title: "Fuerza del equipo (Elo)", note: "Según todos sus resultados", value: (r) => r.elo, show: (n) => decimal(n, 0), relative: true },
  possession: { title: "Mayor posesión (%)", note: note(["possession"]), value: (r) => r.possession, show: (n) => `${decimal(n)}%` },
  pressure: { title: "Mayor presión (menor PPDA)", note: note(["ppda"]), value: (r) => r.ppda, show: (n) => decimal(n), lowest: true },
  finishing: { title: "Diferencia de goles (G − xG)", note: note(["xg"]), value: (r) => r.gDiff, show: (n) => signed(n, 1), delta: true },
  prevented: { title: "Goles evitados (PSxG − GC)", note: note(["psxg"]), value: (r) => r.prevented, show: (n) => signed(n, 1), delta: true },
  cleanSheets: { title: "Porterías a cero", note: note(["cleanSheets"]), value: (r) => r.cleanSheets, show: String },
  last5: { title: "Puntos en los últimos 5", note: note(["last5"]), value: recent, show: String },
  btts: { title: "Marcan los dos", note: note(["btts"]), value: (r) => r.btts / r.played, show: percent },
  over25: { title: "Más de 2.5 goles", note: note(["over25"]), value: (r) => r.over25 / r.played, show: percent },
} satisfies Record<string, Spec>;

export function Ranking({ rows, kind, top = 5 }: Props & { kind: keyof typeof RANKINGS; top?: number }) {
  const [all, setAll] = useState(false);
  const { title, note: warning, value, show, lowest, delta, relative }: Spec = RANKINGS[kind];
  const list = rows.toSorted((a, b) => (lowest ? value(a) - value(b) : value(b) - value(a)));
  const values = list.map(value);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  // Menos es mejor: el menor valor lleva la barra mas larga. Con signo: la longitud es el tamano.
  // El Elo no tiene cero: la barra mide la distancia al mas debil, que conserva una decima parte.
  const size = (n: number) => (relative ? 0.1 + (0.9 * (n - low)) / (high - low || 1) : lowest ? low / n : delta ? Math.abs(n) / Math.max(Math.abs(low), Math.abs(high)) : n / (high || 1));
  return (
    <Panel title={title} note={warning || undefined}>
      <ol className="px-4 py-2 sm:px-5">
        {list.slice(0, all ? undefined : top).map((r) => {
          const n = value(r);
          return (
            <li key={r.team.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 py-1.5 text-sm">
              <TeamLink team={r.team} size={18} />
              <span className={`figures ${delta && n ? (n > 0 ? "text-mint" : "text-rose") : ""}`}>{show(n)}</span>
              <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden>
                <span className={`block h-full rounded-full ${delta ? (n >= 0 ? "bg-mint" : "bg-rose") : "bg-home"}`} style={{ width: `${size(n) * 100}%` }} />
              </span>
            </li>
          );
        })}
      </ol>
      <button type="button" onClick={() => setAll(!all)} className="h-10 w-full border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">
        {all ? "Ver menos" : `Ver los ${rows.length}`}
      </button>
    </Panel>
  );
}

/** Dos medidas por equipo, cada una con su propia escala y sus cifras en columna. */
export function PairedBars({ title, note: subtitle, action, rows, series, last }: Props & {
  title: string; note?: string; action?: ReactNode;
  series: { name: string; short: string; color: string; value: (r: TeamStats) => number; show: (n: number) => string; top: number }[];
  last?: { name: string; cell: (r: TeamStats) => ReactNode };
}) {
  const columns = `minmax(76px,112px) minmax(0,1fr) 46px 46px${last ? " 46px" : ""}`;
  return (
    <Panel title={title} note={subtitle} action={action}>
      <div className="px-4 pt-3 pb-4 sm:px-5">
        <div className="mb-1 grid items-end gap-x-2 text-right text-[11px] text-soft" style={{ gridTemplateColumns: columns }}>
          <span /><span />{series.map((s) => <span key={s.name}>{s.short}</span>)}{last && <span>{last.name}</span>}
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.team.id} className="grid h-7.5 items-center gap-x-2 border-t border-white/[0.04] text-right text-[13px]" style={{ gridTemplateColumns: columns }}>
              <span className="text-left"><TeamLink team={r.team} size={16} /></span>
              <span className="grid gap-[3px]" aria-hidden>
                {series.map((s) => <span key={s.name} className="h-1.5 rounded-full" style={{ width: `${(s.value(r) / s.top) * 100}%`, background: s.color }} />)}
              </span>
              {series.map((s) => <span key={s.name} className="figures">{s.show(s.value(r))}</span>)}
              {last && <span className="figures">{last.cell(r)}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13px] text-soft">
          {series.map((s) => <span key={s.name} className="flex items-center gap-2"><span className="h-1.5 w-4 rounded-full" style={{ background: s.color }} />{s.name}</span>)}
        </p>
      </div>
    </Panel>
  );
}
