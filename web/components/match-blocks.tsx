"use client";
import { useState, type ReactNode } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { anySimulated } from "@/lib/data-source";
import { percent } from "@/lib/format";
import { kitOf, shortName } from "@/lib/kits";
import type { Contribution } from "@/lib/lineup";
import { topScores } from "@/lib/markets";
import { surname } from "@/lib/players";
import { meetings, type Trend } from "@/lib/stats";
import type { Match, Matrix } from "@/lib/types";
import { Kickoff } from "./clock";
import { PlusIcon } from "./icons";
import { Kit } from "./kit";
import { Avatar } from "./player-table";
import { Star } from "./star";
import { Panel, quietButtonClass, Segmented } from "./ui";

const More = ({ open, onClick, children }: { open: boolean; onClick: () => void; children?: ReactNode }) => (
  <button type="button" aria-expanded={open} onClick={onClick} className={quietButtonClass}>{!open && <PlusIcon size={14} />}{open ? "Ver menos" : children ?? "Ver más"}</button>
);

const Segments = ({ count, total, color }: { count: number; total: number; color: string }) => (
  <span className="flex gap-1" aria-hidden>{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < count ? color : "bg-raised"}`} />)}</span>
);

export function Meetings({ matches, home, action }: { matches: Match[]; home: Match["home"]; action?: ReactNode }) {
  const [all, setAll] = useState(false);
  const list = matches.slice(0, all ? undefined : 5);
  const s = meetings(list, home.id);
  return (
    <Panel title="Últimos enfrentamientos (H2H)" action={action}>
      {matches.length ? (
        <>
          <ul className="px-4 py-3 sm:px-5">
            {list.map((m) => {
              const [h, a] = [m.home_goals!, m.away_goals!];
              return (
                <li key={m.id} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2 text-sm">
                  <span className={`flex min-w-0 items-center justify-end gap-2 ${h > a ? "font-semibold" : "text-soft"}`}><span className="truncate">{shortName(m.home.name)}</span><Kit team={m.home.name} size={20} /></span>
                  <span className="figures w-14 rounded-md bg-raised py-1 text-center" title={m.season.label}>{h} - {a}</span>
                  <span className={`flex min-w-0 items-center gap-2 ${a > h ? "font-semibold" : "text-soft"}`}><Kit team={m.away.name} size={20} /><span className="truncate">{shortName(m.away.name)}</span>
                    <span className="ml-auto hidden text-xs font-normal whitespace-nowrap text-soft sm:inline"><Kickoff iso={m.kickoff_at} precise={false} /> {m.kickoff_at.slice(0, 4)}</span></span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] px-4 py-3 sm:px-5">
            <dl className="flex gap-6 text-[13px]">
              {[["Historial", `${s.wins} - ${s.draws} - ${s.losses}`], ["Más de 2.5", `${s.over25}/${s.total}`], ["Ambos marcan", `${s.btts}/${s.total}`]].map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="figures text-base">{v}</dd></div>)}
            </dl>
            {matches.length > 5 && <More open={all} onClick={() => setAll(!all)}>Ver historial completo</More>}
          </div>
        </>
      ) : <p className="px-5 py-6 text-sm text-soft">No hay enfrentamientos guardados desde 2010.</p>}
    </Panel>
  );
}

export function Trends({ list }: { list: Trend[] }) {
  const [all, setAll] = useState(false);
  const color = { home: "bg-home", away: "bg-away", both: "bg-mint" };
  return (
    <Panel title="Tendencias" action={<span className="text-[13px] text-soft">Últimos 10 partidos de cada uno</span>}>
      <ul className="grid gap-5 px-4 py-5 sm:px-5">
        {list.slice(0, all ? undefined : 6).map((t) => (
          <li key={t.key} className="grid gap-2 text-sm">
            <span className="flex justify-between gap-3"><span>{t.text}</span><span className="figures">{t.count} de {t.total}</span></span>
            <Segments count={t.count} total={t.total} color={color[t.side]} />
          </li>
        ))}
      </ul>
      {list.length > 6 && <div className="flex justify-end px-4 pb-4 sm:px-5"><More open={all} onClick={() => setAll(!all)} /></div>}
    </Panel>
  );
}

export function ExactScore({ matrix, home, away, title = "Marcador exacto", note, open = false }: {
  matrix: Matrix; home: string; away: string; title?: string; note?: ReactNode; open?: boolean;
}) {
  const [all, setAll] = useState(open);
  // La ultima fila y columna agrupan "o mas".
  const last = all ? 5 : 3;
  const cells = Array.from({ length: last + 1 }, () => new Array<number>(last + 1).fill(0));
  matrix.forEach((row, h) => row.forEach((p, a) => { cells[Math.min(h, last)][Math.min(a, last)] += p; }));
  const top = Math.max(...cells.flat());
  const scores = topScores(matrix, all ? 10 : 5);
  const label = (n: number) => (n === last ? `${n}+` : n);
  const one = (p: number) => `${(p * 100).toFixed(1)}%`;
  return (
    <Panel title={title} note={note} action={<More open={all} onClick={() => setAll(!all)} />}>
      <div className="grid gap-6 px-4 py-4 sm:px-5 lg:grid-cols-2">
        <table className="w-full border-separate border-spacing-1 text-center text-[13px]">
          <caption className="mb-2 text-left text-sm font-semibold">{home} (filas) y {away} (columnas)</caption>
          <thead><tr className="text-soft"><th><span className="sr-only">Goles</span></th>{cells[0].map((_, a) => <th key={a} className="font-medium">{label(a)}</th>)}</tr></thead>
          <tbody>{cells.map((row, h) => (
            <tr key={h}><th className="w-8 font-medium text-soft">{label(h)}</th>
              {row.map((p, a) => <td key={a} className="rounded-lg py-2" style={{ background: `rgb(79 139 255 / ${0.05 + (p / top) * 0.4})`, boxShadow: p > top * 0.7 ? "inset 0 0 0 1px rgb(99 140 255 / .7)" : undefined }}>{one(p)}</td>)}</tr>
          ))}</tbody>
        </table>
        <div>
          <h3 className="mb-3 text-sm">Top resultados</h3>
          <ol className="grid gap-2.5">
            {scores.map((s) => (
              <li key={`${s.home}-${s.away}`} className="grid grid-cols-[46px_1fr_48px] items-center gap-3 text-sm">
                <span className="figures rounded-md bg-raised py-1 text-center whitespace-nowrap">{s.home} - {s.away}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden><span className={`block h-full rounded-full ${s.home > s.away ? "bg-home" : s.home < s.away ? "bg-away" : "bg-dim"}`} style={{ width: `${(s.p / scores[0].p) * 100}%` }} /></span>
                <span className="figures text-right">{one(s.p)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Panel>
  );
}

export type KeyPlayer = Contribution & { side: "home" | "away" };

export function KeyPlayers({ players, home, away }: { players: KeyPlayer[]; home: string; away: string }) {
  const [who, setWho] = useState<"both" | "home" | "away">("both");
  const [all, setAll] = useState(false);
  const list = players.filter((p) => who === "both" || p.side === who).slice(0, all ? 12 : 5);
  const best = { goal: Math.max(...list.map((p) => p.goal)), assist: Math.max(...list.map((p) => p.assist)) };
  return (
    <Panel id="jugadores" title="Jugadores clave" note="Si es titular • Estimación propia con sus ocasiones de esta temporada, en prueba"
      action={<div className="flex flex-wrap gap-2.5"><Segmented label="Equipo" value={who} onChange={setWho} options={[["both", "Ambos"], ["home", home], ["away", away]]} /><More open={all} onClick={() => setAll(!all)} /></div>}>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-[13px] text-soft"><tr className="h-10 bg-white/[0.02] [&>th]:px-3 [&>th]:font-medium"><th className="w-10">#</th><th>Jugador</th><th>Club</th><th>Gol %</th><th>Asist. %</th><th>Tira al menos 1 vez</th><th className="w-1/4">Goles esta temporada</th><th className="w-14"><span className="sr-only">Seguir</span></th></tr></thead>
          <tbody>{list.map((p, i) => (
            <tr key={p.player.id} className="h-13 border-t border-white/[0.06] transition-colors hover:bg-raised/60 [&>td]:px-3">
              <td className="text-soft">{i + 1}</td>
              <td><span className="flex items-center gap-2.5 font-medium"><Avatar name={p.player.name} team={p.team} photo={p.player.photo} size={32} />{surname(p.player.name)}<span className="font-normal text-soft">({p.player.role})</span></span></td>
              <td><span className="flex items-center gap-2 text-soft"><Kit team={p.team} size={18} />{kitOf(p.team).code}</span></td>
              <td className={p.goal === best.goal ? "font-semibold text-mint" : ""}>{percent(p.goal)}</td>
              <td className={p.assist === best.assist ? "font-semibold text-mint" : ""}>{percent(p.assist)}</td>
              <td>{percent(p.shot)}</td>
              <td>{p.player.totals.played ? <span className="grid gap-1.5"><span className="text-[13px]">{p.player.totals.goals} en {p.player.totals.played} partidos</span>
                <Segments count={Math.round(Math.min(1, p.player.totals.goals / p.player.totals.played) * 10)} total={10} color={p.side === "home" ? "bg-home" : "bg-away"} /></span> : <span className="text-[13px] text-soft">Sin dato</span>}</td>
              <td>{p.player.follow !== null && <Star id={p.player.follow} name={p.player.name} kind="players" />}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Panel>
  );
}

export type Style = { name: string; home: number; away: number };

export function Styles({ home, away, profile, ranking }: { home: string; away: string; profile: Style[]; ranking: Style[] }) {
  return (
    <Panel id="estilos" title="Estilos de juego" note={["Percentil en la liga (0-99)", anySimulated(["playStyle", "ppda", "possession"]) && "Datos simulados"].filter(Boolean).join(" • ")}
      action={<span className="flex gap-4 text-[13px] text-soft"><span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-home" />{home}</span><span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-away" />{away}</span></span>}>
      <div className="grid lg:grid-cols-2">
        <div className="px-4 py-4 sm:px-5">
          <h3 className="text-sm">Perfil táctico</h3>
          <div className="h-[310px]" aria-hidden>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 310 }}>
              <RadarChart data={profile} outerRadius="64%">
                <PolarGrid stroke="var(--color-active)" strokeOpacity={0.5} />
                <PolarAngleAxis dataKey="name" tick={{ fill: "var(--color-soft)", fontSize: 13 }} />
                <PolarRadiusAxis domain={[0, 99]} tickCount={5} tick={{ fill: "var(--color-dim)", fontSize: 11 }} axisLine={false} angle={90} />
                <Radar dataKey="home" stroke="var(--color-home)" strokeWidth={2} fill="var(--color-home)" fillOpacity={0.22} isAnimationActive={false} />
                <Radar dataKey="away" stroke="var(--color-away)" strokeWidth={2} fill="var(--color-away)" fillOpacity={0.18} isAnimationActive={false} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="border-white/[0.06] px-4 py-4 max-lg:border-t sm:px-5 lg:border-l">
          <h3 className="mb-4 text-sm">Ranking en la liga</h3>
          <ul className="grid gap-5">
            {ranking.map((s) => (
              <li key={s.name} className="grid grid-cols-[minmax(96px,150px)_26px_1fr_26px] items-center gap-3 text-sm">
                <span>{s.name}</span><span className="figures text-right">{s.home}</span>
                <span className="relative grid gap-1" aria-hidden>
                  {([["home", "bg-home"], ["away", "bg-away"]] as const).map(([k, c]) => <span key={k} className="h-2 overflow-hidden rounded-full bg-raised"><span className={`block h-full rounded-full ${c}`} style={{ width: `${s[k]}%` }} /></span>)}
                  <span className="absolute inset-y-[-6px] left-1/2 border-l border-dashed border-soft/50" />
                </span>
                <span className="figures">{s.away}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] text-soft">Línea discontinua: mitad de la liga.</p>
        </div>
      </div>
    </Panel>
  );
}
