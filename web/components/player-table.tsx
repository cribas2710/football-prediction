"use client";
import Link from "next/link";
import { useState } from "react";
import { note } from "@/lib/data-source";
import { kitOf } from "@/lib/kits";
import type { Photo as PhotoData } from "@/lib/photos";
import { initials, POSITION_NAME, type PlayerRow } from "@/lib/players";
import { firstDirection, sortRows, type Sort } from "@/lib/sorting";
import { DataTable, type TableColumn } from "./data-table";
import { Kit } from "./kit";
import { Photo } from "./photo";
import { PLAYER_COLUMNS } from "./player-columns";
import { Star } from "./star";
import { Panel, SimulatedBanner } from "./ui";

/** Foto redonda; sin foto con licencia, las iniciales con los colores del club. */
export function Avatar({ name, team, photo, size = 28 }: { name: string; team: string; photo?: PhotoData; size?: number }) {
  const { body } = kitOf(team);
  if (photo) return (
    <span className="relative shrink-0 overflow-hidden rounded-full bg-raised" style={{ width: size, height: size }}>
      <Photo photo={photo} frame={{ width: size, height: size, face: 0.72, x: 0.5, y: 0.5 }} />
    </span>
  );
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-raised font-semibold" style={{ width: size, height: size, fontSize: Math.round(size * 0.34), boxShadow: `inset 0 0 0 1.5px ${body}` }}>
      {initials(name)}
    </span>
  );
}

export function PlayerTable({ players, limit, title = "Estadísticas individuales de jugadores", updated }: {
  players: PlayerRow[]; limit?: number; title?: string; updated?: string;
}) {
  const [sort, setSort] = useState<Sort>({ key: "goals", dir: "desc" });
  // Con limite es el resumen de la portada; sin el, la lista completa: filas altas, foto grande y todos los datos.
  const full = !limit;
  const { goals, xg, assists, xa, involvement, played, perGame, involvementPerGame, share, penalties, clubRank } = PLAYER_COLUMNS;
  const shown = full ? [goals, assists, involvement, played, perGame, involvementPerGame, share, penalties, clubRank, xg, xa] : [goals, xg, assists, xa, involvement, played];
  const columns: TableColumn<PlayerRow>[] = shown.map((c) =>
    ({ ...c, cell: (p) => <span className={`${full ? "text-base" : ""} ${sort.key === c.key ? "font-semibold text-mint" : ""}`}>{c.show(p)}</span> }));
  const list = sortRows(players, columns, sort).slice(0, limit);
  return (
    <Panel title={title} note={[!full && note(["playerXg"]) && "xG y xA: datos simulados", updated && `Datos al ${updated}`].filter(Boolean).join(" • ")}
      action={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {full && <SimulatedBanner metrics={["playerXg"]}>xG y xA: datos simulados</SimulatedBanner>}
        <label className="flex items-center gap-2 text-[13px] whitespace-nowrap text-soft">Ordenar por:
          <select value={sort.key} onChange={(e) => { const c = columns.find((x) => x.key === e.target.value)!; setSort({ key: c.key, dir: firstDirection(c) }); }}
            className="h-8.5 max-w-48 rounded-lg border border-line bg-raised px-2.5 text-text">
            {columns.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
          </select>
        </label>
        </div>
      }>
      <DataTable rows={list} columns={columns} sort={sort} onSort={setSort} rowKey={(p) => p.id} caption={title} minWidth={full ? 1120 : undefined}
        lead={[
          { label: "#", className: "w-10 pl-4 text-soft", cell: (_, i) => i + 1 },
          { label: "Jugador", className: full ? "min-w-56 py-1 sm:py-px" : "min-w-44 py-1.5", cell: (p) => <Person player={p} full={full} /> },
          { label: "Equipo", cell: (p) => <span className="flex items-center gap-2 text-soft" title={p.team}><Kit team={p.team} size={full ? 26 : 18} />{kitOf(p.team).code}</span> },
        ]}
        tail={[{ label: "Seguir", className: "w-14 pr-3", cell: (p) => <Star id={p.id} name={p.name} kind="players" /> }]} />
      {limit && <Link href="/jugadores" className="flex h-10 items-center justify-center border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">
        Ver los {players.length} máximos goleadores →
      </Link>}
    </Panel>
  );
}

function Person({ player: p, full }: { player: PlayerRow; full: boolean }) {
  const avatar = (size: number) => <Avatar name={p.name} team={p.team} photo={p.photo} size={size} />;
  if (!full) return <span className="flex items-center gap-2.5 font-medium">{avatar(44)}<span className="truncate">{p.name}</span></span>;
  return (
    <span className="flex items-center gap-3 sm:gap-4">
      <span className="flex shrink-0 sm:hidden">{avatar(60)}</span><span className="flex shrink-0 max-sm:hidden">{avatar(46)}</span>
      <span><span className="block text-base leading-tight font-semibold sm:text-[17px]">{p.name}</span><span className="block text-xs text-soft">{POSITION_NAME[p.position]}</span></span>
    </span>
  );
}
