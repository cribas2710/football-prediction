"use client";
import Link from "next/link";
import { useState } from "react";
import { note } from "@/lib/data-source";
import { kitOf } from "@/lib/kits";
import type { Photo as PhotoData } from "@/lib/photos";
import { initials, type PlayerRow } from "@/lib/players";
import { firstDirection, sortRows, type Sort } from "@/lib/sorting";
import { DataTable, type TableColumn } from "./data-table";
import { Kit } from "./kit";
import { Photo } from "./photo";
import { PLAYER_COLUMNS } from "./player-columns";
import { Star } from "./star";
import { Panel } from "./ui";

/** Foto redonda; sin foto con licencia, las iniciales con los colores del club. */
export function Avatar({ name, team, photo, size = 28 }: { name: string; team: string; photo?: PhotoData; size?: number }) {
  const { body } = kitOf(team);
  if (photo) return (
    <span className="relative shrink-0 overflow-hidden rounded-full bg-raised" style={{ width: size, height: size }}>
      <Photo photo={photo} frame={{ width: size, height: size, face: 0.72, x: 0.5, y: 0.5 }} />
    </span>
  );
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-raised text-[10px] font-semibold" style={{ width: size, height: size, boxShadow: `inset 0 0 0 1.5px ${body}` }}>
      {initials(name)}
    </span>
  );
}

export function PlayerTable({ players, limit }: { players: PlayerRow[]; limit: number }) {
  const title = "Estadísticas individuales de jugadores";
  const [sort, setSort] = useState<Sort>({ key: "goals", dir: "desc" });
  const { goals, xg, assists, xa, involvement, played } = PLAYER_COLUMNS;
  const columns: TableColumn<PlayerRow>[] = [goals, xg, assists, xa, involvement, played].map((c) =>
    ({ ...c, cell: (p) => <span className={sort.key === c.key ? "font-semibold text-mint" : ""}>{c.show(p)}</span> }));
  const list = sortRows(players, columns, sort).slice(0, limit);
  return (
    <Panel title={title} note={note(["playerXg"]) && "xG y xA: datos simulados"}
      action={
        <label className="flex items-center gap-2 text-[13px] text-soft">Ordenar por:
          <select value={sort.key} onChange={(e) => { const c = columns.find((x) => x.key === e.target.value)!; setSort({ key: c.key, dir: firstDirection(c) }); }}
            className="h-8.5 rounded-lg border border-line bg-raised px-2.5 text-text">
            {columns.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
          </select>
        </label>
      }>
      <DataTable rows={list} columns={columns} sort={sort} onSort={setSort} rowKey={(p) => p.id} caption={title}
        lead={[
          { label: "#", className: "w-10 pl-4 text-soft", cell: (_, i) => i + 1 },
          { label: "Jugador", className: "min-w-44 py-1.5", cell: (p) => <span className="flex items-center gap-2.5 font-medium"><Avatar name={p.name} team={p.team} photo={p.photo} size={44} /><span className="truncate">{p.name}</span></span> },
          { label: "Equipo", cell: (p) => <span className="flex items-center gap-2 text-soft" title={p.team}><Kit team={p.team} size={18} />{kitOf(p.team).code}</span> },
        ]}
        tail={[{ label: "Seguir", className: "w-14 pr-3", cell: (p) => <Star id={p.id} name={p.name} kind="players" /> }]} />
      <Link href="/jugadores" className="flex h-10 items-center justify-center border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">
        Ver los {players.length} máximos goleadores →
      </Link>
    </Panel>
  );
}
