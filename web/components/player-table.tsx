"use client";
import Link from "next/link";
import { useState } from "react";
import { note, type Metric } from "@/lib/data-source";
import { decimal } from "@/lib/format";
import { kitOf } from "@/lib/kits";
import type { Photo as PhotoData } from "@/lib/photos";
import { initials, type PlayerRow } from "@/lib/players";
import { firstDirection, sortRows, type Sort } from "@/lib/sorting";
import { DataTable, type TableColumn } from "./data-table";
import { Kit } from "./kit";
import { Photo } from "./photo";
import { Star } from "./star";
import { Panel } from "./ui";

const tell = (text: string, ...metrics: Metric[]) => [text, note(metrics) && `${note(metrics)}.`].filter(Boolean).join(" ");
const whole = (n: number | null) => (n === null ? "–" : String(n));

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

export function PlayerTable({ players, limit, title = "Estadísticas individuales de jugadores", updated }: {
  players: PlayerRow[]; limit?: number; title?: string; updated?: string;
}) {
  const [sort, setSort] = useState<Sort>({ key: "goals", dir: "desc" });
  const best = (key: string) => (sort.key === key ? "font-semibold text-mint" : "");
  const column = (key: string, label: string, name: string, help: string, value: (p: PlayerRow) => number | null, show: (n: number | null) => string): TableColumn<PlayerRow> =>
    ({ key, label, name, help, value, cell: (p) => <span className={best(key)}>{show(value(p))}</span> });
  const tenth = (n: number | null) => (n === null ? "–" : decimal(n));
  const columns = [
    column("goals", "Goles", "Goles", "Goles en la Premier League esta temporada.", (p) => p.goals, whole),
    column("xg", "xG", "Goles esperados", tell("Goles que merecía según sus tiros.", "playerXg"), (p) => p.xg, tenth),
    column("assists", "Asist.", "Asistencias", "Pases de gol. “–”: la fuente no da el dato.", (p) => p.assists, whole),
    column("xa", "xA", "Asistencias esperadas", tell("Asistencias que merecía según sus pases.", "playerXg"), (p) => p.xa, tenth),
    column("involvement", "G+A", "Goles más asistencias", "“–” si faltan las asistencias.", (p) => p.involvement, whole),
    column("played", "PJ", "Partidos jugados", "Partidos en los que ha participado.", (p) => p.played, whole),
  ];
  const names: Record<string, string> = { goals: "Goles", xg: "xG", assists: "Asistencias", xa: "xA", involvement: "G+A", played: "Partidos" };
  const list = sortRows(players, columns, sort).slice(0, limit);
  const warning = [note(["playerXg"]) && "xG y xA: datos simulados", updated && `Goles al ${updated}`].filter(Boolean).join(" • ");
  return (
    <Panel title={title} note={warning || undefined}
      action={
        <label className="flex items-center gap-2 text-[13px] text-soft">Ordenar por:
          <select value={sort.key} onChange={(e) => { const c = columns.find((x) => x.key === e.target.value)!; setSort({ key: c.key, dir: firstDirection(c) }); }}
            className="h-8.5 rounded-lg border border-line bg-raised px-2.5 text-text">
            {columns.map((c) => <option key={c.key} value={c.key}>{names[c.key]}</option>)}
          </select>
        </label>
      }>
      <DataTable rows={list} columns={columns} sort={sort} onSort={setSort} rowKey={(p) => p.id} caption={title}
        lead={[
          { label: "#", className: "w-10 pl-4 text-soft", cell: (_, i) => i + 1 },
          { label: "Jugador", className: "min-w-44", cell: (p) => <span className="flex items-center gap-2.5 font-medium"><Avatar name={p.name} team={p.team} photo={p.photo} size={32} /><span className="truncate">{p.name}</span></span> },
          { label: "Equipo", cell: (p) => <span className="flex items-center gap-2 text-soft" title={p.team}><Kit team={p.team} size={18} />{kitOf(p.team).code}</span> },
        ]}
        tail={[{ label: "Seguir", className: "w-14 pr-3", cell: (p) => <Star id={p.id} name={p.name} kind="players" /> }]} />
      {limit && (
        <Link href="/jugadores" className="flex h-10 items-center justify-center border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">
          Ver todos los jugadores →
        </Link>
      )}
    </Panel>
  );
}
