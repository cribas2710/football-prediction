"use client";
import { useState } from "react";
import { note } from "@/lib/data-source";
import { kitOf, shortName } from "@/lib/kits";
import { initials, POSITION_NAME, type PlayerRow } from "@/lib/players";
import { firstDirection, sortRows, type Sort } from "@/lib/sorting";
import { Kit } from "./kit";
import { Photo } from "./photo";
import { PLAYER_COLUMNS, type PlayerColumn } from "./player-columns";
import { Star } from "./star";

const { goals, assists, involvement, played, perGame, involvementPerGame, share, penalties, clubRank, xg, xa } = PLAYER_COLUMNS;
const MAIN: PlayerColumn[] = [goals, assists, involvement, played];
const REAL: PlayerColumn[] = [perGame, involvementPerGame, share, penalties, clubRank];
const EXPECTED: PlayerColumn[] = [xg, xa];
const ALL = [...MAIN, ...REAL, ...EXPECTED];

export function PlayerCards({ players }: { players: PlayerRow[] }) {
  const [sort, setSort] = useState<Sort>({ key: "goals", dir: "desc" });
  const choose = (key: string) => setSort({ key, dir: firstDirection(ALL.find((c) => c.key === key)!) });
  return (
    <section className="grid grid-cols-1 gap-4">
      <label className="flex min-w-0 max-w-full items-center gap-2 justify-self-start text-sm whitespace-nowrap text-soft">Ordenar por:
        <select value={sort.key} onChange={(e) => choose(e.target.value)} className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-panel px-3 font-medium text-text">
          {ALL.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
        </select>
      </label>
      <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sortRows(players, ALL, sort).map((p, i) => <Card key={p.id} player={p} place={i + 1} active={sort.key} />)}
      </ol>
      <details className="card px-5 py-3 text-sm">
        <summary className="font-medium">Qué significa cada dato</summary>
        <dl className="mt-3 grid gap-x-8 gap-y-2 pb-1 md:grid-cols-2">
          {ALL.map((c) => <div key={c.key}><dt className="inline font-medium">{c.label}: </dt><dd className="inline text-soft">{c.help}</dd></div>)}
        </dl>
      </details>
    </section>
  );
}

function Card({ player: p, place, active }: { player: PlayerRow; place: number; active: string }) {
  const tone = (c: PlayerColumn) => (c.key === active ? "text-mint" : "");
  return (
    <li className="card grid min-h-[300px] grid-cols-[132px_minmax(0,1fr)] overflow-hidden sm:grid-cols-[176px_minmax(0,1fr)]">
      <Portrait player={p} eager={place <= 3} />
      <div className="flex min-w-0 flex-col px-3.5 py-3 sm:px-4">
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0 pt-1">
            <h2 className="text-[17px] leading-tight"><span className="mr-1.5 font-normal text-soft">{place}</span>{p.name}</h2>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-soft">
              <Kit team={p.team} size={18} /><span className="text-text">{shortName(p.team)}</span>{POSITION_NAME[p.position] && <span>{POSITION_NAME[p.position]}</span>}
            </p>
          </div>
          <Star id={p.id} name={p.name} kind="players" className="-mt-0.5 -mr-2" />
        </div>
        <dl className="my-3 grid grid-cols-4 gap-1">
          {MAIN.map((c) => (
            <div key={c.key} className="flex flex-col-reverse">
              <dt className="text-xs text-soft">{c.label}</dt><dd className={`text-xl font-bold ${tone(c)}`}>{c.show(p)}</dd>
            </div>
          ))}
        </dl>
        <dl className="mt-auto text-[13px]">
          {[...REAL, ...EXPECTED].map((c) => (
            <div key={c.key} className="flex justify-between gap-2 border-t border-white/[0.06] py-1">
              <dt className="text-soft">{c.label}{EXPECTED.includes(c) && note(["playerXg"]) && <span className="text-amber"> (simulado)</span>}</dt>
              <dd className={`figures ${tone(c)}`}>{c.show(p)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </li>
  );
}

/** Foto a todo el alto de la tarjeta. Sin foto con licencia, las iniciales sobre los colores del club. */
function Portrait({ player: p, eager }: { player: PlayerRow; eager: boolean }) {
  return (
    <div className="relative overflow-hidden bg-raised">
      {p.photo ? (
        // El marco es algo mas alto que la tarjeta: si un nombre ocupa dos lineas, no queda hueco.
        <span className="absolute top-0 left-1/2 h-[420px] w-[176px] -translate-x-1/2"><Photo photo={p.photo} alt={p.name} eager={eager} frame={{ width: 176, height: 420, face: 0.29, x: 0.5, y: 0.33 }} /></span>
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center text-5xl font-bold text-white [text-shadow:0_2px_10px_#000]"
          style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${kitOf(p.team).body} 60%, #0c1222), #0c1222)` }}>{initials(p.name)}</span>
      )}
    </div>
  );
}
