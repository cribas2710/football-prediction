import type { Metadata } from "next";
import { Plot, type Point } from "@/components/scatter";
import { Standings } from "@/components/standings";
import { Panel, TeamLink } from "@/components/ui";
import { getSeason } from "@/lib/data";
import { decimal, percent } from "@/lib/format";
import { leagueTable, type Row } from "@/lib/stats";

export const metadata: Metadata = { title: "Estadísticas" };

export default async function Page() {
  const rows = leagueTable(await getSeason()).filter((r) => r.played);
  const attack = (r: Row) => r.goalsFor / r.played;
  const defence = (r: Row) => r.goalsAgainst / r.played;
  const recent = (r: Row) => r.form.slice(-5).reduce((s, x) => s + (x === "W" ? 3 : x === "D" ? 1 : 0), 0);
  const range = (values: number[], pad: number, step: number): [number, number] => [
    Math.max(0, Math.floor((Math.min(...values) - pad) / step + 1e-9) * step), Math.ceil((Math.max(...values) + pad) / step - 1e-9) * step,
  ];
  const steps = ([from, to]: [number, number], step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const attackRange = range(rows.map(attack), 0.1, 0.4);
  const defenceRange = range(rows.map(defence), 0.1, 0.4);
  const pointRange = range(rows.flatMap((r) => [r.points, r.expected]), 1, 10);
  const average = rows.reduce((s, r) => s + attack(r), 0) / rows.length;
  const points = (x: (r: Row) => number, y: (r: Row) => number, detail: (r: Row) => string): Point[] =>
    rows.map((r) => ({ x: x(r), y: y(r), name: r.team.name, team: r.team.name, detail: detail(r) }));
  const rankings: [string, (r: Row) => number, (n: number) => string][] = [
    ["Porterías a cero", (r) => r.cleanSheets, String],
    ["Más de 2.5 goles", (r) => r.over25 / r.played, percent],
    ["Marcan los dos", (r) => r.btts / r.played, percent],
    ["Puntos en los últimos 5", recent, String],
  ];

  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl">Estadísticas</h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Ataque y defensa">
          {/* Eje vertical invertido: arriba, quien recibe menos. */}
          <Plot x="Goles a favor por partido" y="Goles recibidos por partido (arriba, menos)" middle={{ x: average, y: average }}
            reversed domain={{ x: attackRange, y: defenceRange }} ticks={{ x: steps(attackRange, 0.4), y: steps(defenceRange, 0.4) }}
            points={points(attack, defence, (r) => `${decimal(attack(r), 2)} a favor, ${decimal(defence(r), 2)} en contra`)} />
        </Panel>
        <Panel title="Puntos reales y esperados">
          <Plot x="Puntos esperados" y="Puntos reales" diagonal format="whole" domain={{ x: pointRange, y: pointRange }} ticks={{ x: steps(pointRange, 10), y: steps(pointRange, 10) }}
            points={points((r) => r.expected, (r) => r.points, (r) => `${r.points} puntos, ${decimal(r.expected)} esperados`)} />
        </Panel>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {rankings.map(([title, value, format]) => {
          const list = rows.toSorted((a, b) => value(b) - value(a)).slice(0, 5);
          return (
            <Panel key={title} title={title}>
              <ol className="px-4 py-2 sm:px-5">
                {list.map((r) => (
                  <li key={r.team.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 py-2">
                    <TeamLink team={r.team} size={20} /><span className="figures text-lg">{format(value(r))}</span>
                    <span className="col-span-2 h-1 bg-ink"><span className="block h-full bg-home" style={{ width: `${(value(r) / (value(list[0]) || 1)) * 100}%` }} /></span>
                  </li>
                ))}
              </ol>
            </Panel>
          );
        })}
      </div>
      <Standings rows={rows} full />
    </div>
  );
}
