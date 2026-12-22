"use client";
import { useState } from "react";
import { dayKey, dayName, shiftDay } from "@/lib/format";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { MatchRow } from "./match-row";
import { Switch } from "./standings";
import { useToday } from "./today";

export function Schedule({ matches, renderedAt }: { matches: Match[]; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  const [competition, setCompetition] = useState("");
  const [odds, setOdds] = useState(false);
  const [chosen, setChosen] = useState<string>();

  const competitions = [...new Map(matches.map((m) => [m.season.competition.code, m.season.competition.name]))];
  const filtered = matches.filter((m) => !competition || m.season.competition.code === competition);
  const byDay = Map.groupBy(filtered, (m) => dayKey(m.kickoff_at, zone));
  const days = [...byDay.keys()].sort();
  const day = chosen ?? days.find((d) => d >= today) ?? days.at(-1) ?? today;
  const previous = days.findLast((d) => d < day);
  const next = days.find((d) => d > day);
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 3));
  const list = byDay.get(day) ?? [];
  const arrow = "grid w-11 shrink-0 place-items-center text-xl hover:bg-raised disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="mx-auto max-w-[860px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Partidos</h1>
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Competición" value={competition} onChange={(e) => setCompetition(e.target.value)} className="h-[34px] bg-raised px-3 text-sm">
            <option value="">Todas las competiciones</option>
            {competitions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
          <Switch value={odds} onChange={setOdds} options={["%", "Cuota justa"]} label="Formato" />
        </div>
      </div>
      <div className="mb-4 flex h-16 bg-panel">
        <button type="button" className={arrow} disabled={!previous} onClick={() => setChosen(previous)} aria-label="Día anterior con partidos">‹</button>
        <div className="grid flex-1 grid-cols-3 sm:grid-cols-7">
          {week.map((d, i) => {
            const count = byDay.get(d)?.length ?? 0;
            return (
              <button key={d} type="button" onClick={() => setChosen(d)} aria-pressed={d === day}
                aria-label={`${dayName(d, { weekday: "long", day: "numeric", month: "long" })}, ${count} partidos`}
                className={`place-content-center text-center leading-tight transition-colors ${i < 2 || i > 4 ? "hidden sm:grid" : "grid"} ${
                  d === day ? "bg-action text-white" : count ? "hover:bg-raised" : "text-soft hover:bg-raised"}`}>
                <span className="text-[13px]">{d === today ? "hoy" : dayName(d, { weekday: "short" })}</span>
                <span className="figures text-lg">{dayName(d, { day: "numeric", month: "short" })}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className={arrow} disabled={!next} onClick={() => setChosen(next)} aria-label="Día siguiente con partidos">›</button>
      </div>
      {list.length ? (
        [...Map.groupBy(list, (m) => m.season.competition.name)].map(([name, group]) => (
          <section key={name} className="mb-4 bg-panel">
            <h2 className="border-b border-line px-4 py-3 text-[15px] sm:px-5">{name}</h2>
            {group.map((m) => <MatchRow key={m.id} match={m} odds={odds} />)}
          </section>
        ))
      ) : (
        <div className="bg-panel px-5 py-10 text-center">
          <p>No hay partidos este día.</p>
          {next && <button type="button" onClick={() => setChosen(next)} className="mt-3 text-home hover:underline">Ir al {dayName(next, { weekday: "long", day: "numeric", month: "long" })}</button>}
        </div>
      )}
    </div>
  );
}
