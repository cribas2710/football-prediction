"use client";
import { useState } from "react";
import { decimal, signed } from "@/lib/format";
import type { Row } from "@/lib/stats";
import { Form, Panel, TeamLink } from "./ui";

export function Standings({ rows, full = false }: { rows: Row[]; full?: boolean }) {
  const [expected, setExpected] = useState(false);
  const sorted = expected ? [...rows].sort((a, b) => b.expected - a.expected) : rows;
  const cell = "px-1.5 text-right sm:px-2";
  return (
    <Panel title="Premier League"
      action={<Switch value={expected} onChange={setExpected} options={["Tabla real", "Tabla esperada"]} label="Orden de la tabla" />}>
      <div className="overflow-x-auto">
        <table className="w-full text-[15px]">
          <thead className="text-[13px] text-soft">
            <tr className="h-10 [&>th]:font-medium">
              <th className="w-11 pl-4 text-left sm:pl-5"><span className="sr-only">Posición</span></th>
              <th className="text-left">Equipo</th>
              <th className={`${cell} max-sm:hidden`} title="Partidos jugados">PJ</th>
              {full && <><th className={`${cell} max-sm:hidden`} title="Ganados">G</th><th className={`${cell} max-sm:hidden`} title="Empatados">E</th><th className={`${cell} max-sm:hidden`} title="Perdidos">P</th></>}
              <th className={`${cell} max-sm:hidden`} title="Diferencia de goles">DG</th>
              <th className={cell}>Puntos</th>
              <th className={cell} title="Puntos que sumaban las probabilidades de nuestro modelo antes de cada partido">Esperados</th>
              <th className={`${cell} pr-4 sm:pr-5`} title="Puntos reales menos esperados">Dif.</th>
              {full && <th className="hidden pr-5 text-left md:table-cell">Últimos 5</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.team.id} className="h-11 border-t border-line">
                <td className="figures pl-4 text-soft sm:pl-5">{i + 1}</td>
                <td className="max-w-40 font-medium"><TeamLink team={r.team} /></td>
                <td className={`${cell} text-soft max-sm:hidden`}>{r.played}</td>
                {full && <><td className={`${cell} max-sm:hidden`}>{r.won}</td><td className={`${cell} max-sm:hidden`}>{r.drawn}</td><td className={`${cell} max-sm:hidden`}>{r.lost}</td></>}
                <td className={`${cell} text-soft max-sm:hidden`}>{signed(r.goalsFor - r.goalsAgainst)}</td>
                <td className={`${cell} figures text-lg ${expected ? "text-soft" : ""}`}>{r.points}</td>
                <td className={`${cell} figures text-lg ${expected ? "" : "text-soft"}`}>{decimal(r.expected)}</td>
                <td className={`${cell} pr-4 sm:pr-5`}>{signed(r.points - r.expected, 1)}</td>
                {full && <td className="hidden pr-5 md:table-cell"><Form results={r.form} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function Switch({ value, onChange, options, label }: {
  value: boolean; onChange: (v: boolean) => void; options: [string, string]; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 bg-ink p-[3px] text-[13px]">
      {options.map((name, i) => (
        <button key={name} type="button" aria-pressed={value === Boolean(i)} onClick={() => onChange(Boolean(i))}
          className={`h-7 px-2.5 font-medium whitespace-nowrap transition-colors ${value === Boolean(i) ? "bg-action text-white" : "text-soft hover:text-text"}`}>
          {name}
        </button>
      ))}
    </div>
  );
}
