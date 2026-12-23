"use client";
import { useState } from "react";
import { decimal, percent } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { describe, minuteOf, place, radius, summary, type SideShot } from "@/lib/shots";
import { Kit } from "./kit";
import { Panel } from "./ui";

const LINES = ["M0 0H105V68H0Z", "M52.5 0V68", "M0 13.84H16.5V54.16H0", "M105 13.84H88.5V54.16H105", "M0 24.84H5.5V43.16H0", "M105 24.84H99.5V43.16H105", "M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3", "M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3"];
const COLOR = { home: "var(--color-home)", away: "var(--color-away)" };
const key = (s: SideShot) => `${s.match_id}-${s.number}`;

/** Relleno = gol; medio = a puerta; solo borde = fuera, al palo o bloqueado. */
const fill = (s: SideShot) => (s.outcome === "goal" ? 1 : s.outcome === "saved" ? 0.45 : 0.08);

export function ShotMap({ shots, home, away, title, note }: { shots: SideShot[]; home: string; away: string; title: string; note?: string }) {
  const [active, setActive] = useState<SideShot | null>(null);
  // Los goles, encima; entre los demas, los pequenos sobre los grandes.
  const drawn = shots.toSorted((a, b) => Number(a.outcome === "goal") - Number(b.outcome === "goal") || b.xg - a.xg);
  const [h, a] = [summary(shots, "home"), summary(shots, "away")];
  const rows: [string, string | number, string | number][] = [
    ["Goles", h.goals, a.goals], ["Goles esperados (xG)", decimal(h.xg, 2), decimal(a.xg, 2)], ["Tiros", h.shots, a.shots], ["A puerta", h.onTarget, a.onTarget],
    ["Desde el área", h.inside, a.inside], ["xG por tiro", decimal(h.each, 2), decimal(a.each, 2)],
  ];
  const spot = active && place(active);
  return (
    <Panel id="tiros" title={title} note={note}>
      <div className="grid grid-cols-1 items-center gap-5 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <figure className="mx-auto w-full max-w-[800px] min-w-0">
          <div className="mb-2 flex justify-between gap-3 text-sm font-semibold">
            <span className="flex items-center gap-2"><Kit team={home} size={20} />{shortName(home)} →</span>
            <span className="flex items-center gap-2">← {shortName(away)}<Kit team={away} size={20} /></span>
          </div>
          <div className="relative" onPointerLeave={() => setActive(null)}>
            <svg viewBox="-1 -1 107 70" className="block w-full" role="img" aria-label={`${title}: ${home}, ${h.shots} tiros; ${away}, ${a.shots} tiros`}>
              <g fill="none" stroke="rgb(110 145 255 / .3)" strokeWidth="0.25">
                {LINES.map((d) => <path key={d} d={d} />)}<circle cx="52.5" cy="34" r="9.15" />
              </g>
              {drawn.map((s) => {
                const { x, y } = place(s);
                return <circle key={key(s)} cx={x} cy={y} r={radius(s.xg)} fill={COLOR[s.side]} fillOpacity={fill(s)}
                  stroke={s.outcome === "goal" ? "var(--color-text)" : COLOR[s.side]} strokeWidth={active === s ? 0.7 : 0.3} />;
              })}
              {drawn.map((s) => {
                const { x, y } = place(s);
                return <circle key={key(s)} cx={x} cy={y} r={Math.max(1.6, radius(s.xg))} fill="transparent" className="cursor-pointer" onPointerEnter={() => setActive(s)} onClick={() => setActive(s)} />;
              })}
            </svg>
            {active && spot && (
              <div className="pointer-events-none absolute z-10 w-max max-w-56 rounded-xl border border-active bg-raised px-3 py-2 text-[13px] shadow-glow"
                style={{ left: `${((spot.x + 1) / 107) * 100}%`, top: `${((spot.y + 1) / 70) * 100}%`, transform: `translate(${spot.x > 52 ? "calc(-100% - 14px)" : "14px"}, ${spot.y > 34 ? "-100%" : "0"})` }}>
                <strong className="block font-semibold">{active.footballer.name} • {minuteOf(active)}</strong>
                <span className="block text-soft">{describe(active)}</span>{!active.own_goal && <span className="block">xG {decimal(active.xg, 2)}</span>}
              </div>
            )}
          </div>
          <figcaption className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-soft">
            {([["Gol", 1, "var(--color-text)"], ["A puerta", 0.45, "var(--color-soft)"], ["Fuera, al palo o bloqueado", 0.08, "var(--color-soft)"]] as const).map(([name, opacity, stroke]) => (
              <span key={name} className="flex items-center gap-1.5"><svg width="14" height="14" aria-hidden><circle cx="7" cy="7" r="5.5" fill="var(--color-soft)" fillOpacity={opacity} stroke={stroke} strokeWidth="1.5" /></svg>{name}</span>
            ))}
            <span>Más grande = ocasión más clara (xG)</span>
          </figcaption>
        </figure>
        <table className="w-full text-sm">
          <caption className="sr-only">Resumen de tiros</caption>
          <thead><tr className="h-10"><th className="w-16 text-left"><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-home" /><Kit team={home} size={22} /></span><span className="sr-only">{home}</span></th><th><span className="sr-only">Dato</span></th>
            <th className="w-16"><span className="flex items-center justify-end gap-1.5"><Kit team={away} size={22} /><i className="size-2.5 rounded-full bg-away" /></span><span className="sr-only">{away}</span></th></tr></thead>
          <tbody>{rows.map(([name, x, y]) => (
            <tr key={name} className="h-10 border-t border-white/[0.06]"><td className="text-left font-semibold">{x}</td><th className="text-center font-normal text-soft">{name}</th><td className="text-right font-semibold">{y}</td></tr>
          ))}
          <tr className="h-10 border-t border-white/[0.06]"><td className="font-semibold">{h.shots ? percent(h.onTarget / h.shots) : "–"}</td><th className="text-center font-normal text-soft">Puntería</th><td className="text-right font-semibold">{a.shots ? percent(a.onTarget / a.shots) : "–"}</td></tr></tbody>
        </table>
      </div>
      <div className="sr-only"><table><caption>Lista de tiros</caption><tbody>{shots.map((s) => (
        <tr key={key(s)}><th>{s.footballer.name}</th><td>{s.side === "home" ? home : away}</td><td>{minuteOf(s)}</td><td>{describe(s)}</td><td>xG {decimal(s.xg, 2)}</td></tr>
      ))}</tbody></table></div>
    </Panel>
  );
}
