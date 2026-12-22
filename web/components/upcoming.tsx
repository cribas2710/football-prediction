"use client";
import Link from "next/link";
import { useState } from "react";
import { calendar } from "@/lib/calendar";
import { dayName, shiftDay, timeOf } from "@/lib/format";
import { shortName } from "@/lib/kits";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { ChevronLeft, ChevronRight } from "./icons";
import { Kit } from "./kit";
import { Star } from "./star";
import { useToday } from "./today";
import { Panel, ResultBar, Segmented } from "./ui";

const arrow = "grid size-8 shrink-0 place-items-center rounded-lg border border-line text-soft transition-colors hover:border-active hover:text-text disabled:opacity-30";

export function Upcoming({ matches, renderedAt }: { matches: Match[]; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  const [mode, setMode] = useState<"day" | "round">("day");
  const [chosenDay, setDay] = useState<string>();
  const [chosenRound, setRound] = useState<number>();
  const c = calendar(matches, today, zone);
  const day = chosenDay ?? c.nextDay;
  const round = chosenRound ?? c.nextRound;
  const list = (mode === "day" ? c.byDay.get(day) : c.byRound.get(round)) ?? [];

  const dayText = (d: string) => dayName(d, { weekday: "short", day: "numeric", month: "short" });
  const label = (d: string) => (d === today ? `Hoy, ${dayText(d)}` : d === shiftDay(today, 1) ? `Mañana, ${dayText(d)}` : dayText(d));
  const step = (by: 1 | -1) => (mode === "day" ? c.days[c.days.indexOf(day) + by] : c.rounds[c.rounds.indexOf(round) + by]);
  const [previous, next] = [step(-1), step(1)];
  const go = (to: string | number) => (typeof to === "string" ? setDay(to) : setRound(to));
  const when = (m: Match) => {
    if (m.status === "live") return "En vivo";
    if (m.status === "postponed") return "Aplazado";
    const time = m.status === "finished" ? "Final" : m.kickoff_precision === "time" ? timeOf(m.kickoff_at, zone) : "Por fijar";
    return mode === "day" ? time : `${dayName(c.dayOf(m), { weekday: "short", day: "numeric" })} ${time}`;
  };
  return (
    <Panel title="Partidos de hoy y próximos">
      <div className="grid gap-2 border-b border-white/[0.06] p-3">
        <Segmented label="Filtrar partidos" value={mode} onChange={setMode} options={[["day", "Por día"], ["round", "Por jornada"]]} className="[&>button]:flex-1 [&>button]:justify-center" />
        <div className="flex items-center gap-2">
          <button type="button" className={arrow} disabled={previous === undefined} onClick={() => go(previous!)} aria-label={mode === "day" ? "Día anterior con partidos" : "Jornada anterior"}><ChevronLeft size={15} /></button>
          <select aria-label={mode === "day" ? "Día" : "Jornada"} value={mode === "day" ? day : round} onChange={(e) => go(mode === "day" ? e.target.value : Number(e.target.value))}
            className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-raised px-2 text-center text-[13px] font-medium">
            {mode === "day" ? c.days.map((d) => <option key={d} value={d}>{label(d)}</option>) : c.rounds.map((r) => <option key={r} value={r}>Jornada {r}{r === c.nextRound ? " (próxima)" : ""}</option>)}
          </select>
          <button type="button" className={arrow} disabled={next === undefined} onClick={() => go(next!)} aria-label={mode === "day" ? "Día siguiente con partidos" : "Jornada siguiente"}><ChevronRight size={15} /></button>
        </div>
      </div>
      <ul className="grid gap-2 p-3">
        {list.map((m) => (
          <li key={m.id} className="relative flex items-center gap-1 rounded-xl border border-line bg-raised/40 py-2 pr-1 pl-3 transition-colors hover:border-active hover:bg-raised">
            <div className="min-w-0 flex-1">
              <p className="mb-1 flex items-center gap-2 text-[11px] text-soft">
                <span className={`rounded px-1.5 py-0.5 font-medium whitespace-nowrap ${m.status === "live" ? "bg-away/15 text-away" : "bg-white/6 text-text"}`}>{when(m)}</span>
                <span className="truncate">{m.season.competition.name}</span>
              </p>
              <Link href={`/partidos/${m.id}`} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 text-[13px] font-medium after:absolute after:inset-0">
                <span className="flex min-w-0 items-center gap-1.5"><Kit team={m.home.name} size={18} /><span className="truncate">{shortName(m.home.name)}</span></span>
                {m.home_goals !== null && m.away_goals !== null
                  ? <span className="figures whitespace-nowrap">{m.home_goals} - {m.away_goals}</span>
                  : <span className="text-[11px] font-normal text-dim">vs</span>}
                <span className="flex min-w-0 items-center justify-end gap-1.5"><span className="truncate">{shortName(m.away.name)}</span><Kit team={m.away.name} size={18} /></span>
              </Link>
              {m.forecast && <ResultBar className="mt-1.5 h-1" parts={[[m.forecast.p_home, "bg-home"], [m.forecast.p_draw, "bg-draw"], [m.forecast.p_away, "bg-away"]]} />}
            </div>
            <Star id={m.id} name={`${m.home.name} - ${m.away.name}`} />
          </li>
        ))}
        {!list.length && <li className="px-2 py-6 text-center text-sm text-soft">No hay partidos.</li>}
      </ul>
      <Link href="/partidos" className="flex h-11 items-center justify-center border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">Ver todos los partidos →</Link>
    </Panel>
  );
}
