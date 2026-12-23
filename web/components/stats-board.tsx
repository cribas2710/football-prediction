"use client";
import Link from "next/link";
import { useState } from "react";
import { per90, type TeamStats } from "@/lib/advanced";
import { note } from "@/lib/data-source";
import { decimal } from "@/lib/format";
import { DEFAULT_LEAGUE } from "@/lib/leagues";
import { Delta } from "./data-table";
import { LeagueSelect } from "./league-select";
import { AttackDefence, GoalsChart, PairedBars, PointsChart, PressureChart, Ranking } from "./team-charts";
import { AdvancedTable } from "./team-tables";
import { Segmented, SimulatedBanner } from "./ui";

const TOPICS = [["all", "Todas"], ["xg", "xG / xPts"], ["press", "Presión & PPDA"], ["ball", "Posesión"], ["defence", "Defensa"]] as const;
type Topic = (typeof TOPICS)[number][0];
const select = "h-8 rounded-lg border border-line bg-raised px-2 text-[13px] text-text";

export function StatsBoard({ rows: all, season, rounds }: { rows: TeamStats[]; season: string; rounds: number }) {
  const [scale, setScale] = useState<"each" | "total">("total");
  const [topic, setTopic] = useState<Topic>("all");
  const [goalsBy, setGoalsBy] = useState<"goals" | "xg" | "gap">("goals");
  const [ballBy, setBallBy] = useState<"possession" | "progressive">("possession");
  // Las metricas avanzadas llegan al dia siguiente: las graficas esperan a tenerlas.
  const rows = all.filter((r) => r.measured);
  const pending = all.reduce((n, r) => n + r.played - r.measured, 0) / 2;
  const each = scale === "each";
  const on = (...topics: Topic[]) => topic === "all" || topics.includes(topic);
  const [goals, xg] = [(r: TeamStats) => (each ? per90(r.measuredGoals, r.measured) : r.measuredGoals), (r: TeamStats) => (each ? per90(r.xg, r.measured) : r.xg)];
  const order = { goals, xg, gap: (r: TeamStats) => r.gDiff }[goalsBy];
  const topGoals = Math.max(...rows.flatMap((r) => [goals(r), xg(r)]));
  const progressive = rows.map((r) => r.progressive);
  const name = DEFAULT_LEAGUE.name;
  const fours = "grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-4";

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Estadísticas Avanzadas</h1>
          <p className="mt-1 text-sm text-soft">Análisis y métricas esperadas • {name} • {rounds} jornadas completadas{pending > 0 && ` • Métricas avanzadas pendientes de ${pending} ${pending === 1 ? "partido" : "partidos"}`}</p>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl border border-line bg-ink/60 p-1 text-[13px] font-medium">
            <span aria-current="page" className="flex h-7.5 items-center rounded-lg bg-[#1c2a4d] px-3 ring-1 ring-active">Equipos</span>
            <Link href="/jugadores" className="flex h-7.5 items-center rounded-lg px-3 text-soft transition-colors hover:text-text">Jugadores</Link>
          </div>
          <LeagueSelect leagues={[DEFAULT_LEAGUE]} value={DEFAULT_LEAGUE.slug} onChange={() => {}} />
          <select aria-label="Temporada" className="h-10 rounded-xl border border-line bg-panel px-3 text-sm font-medium"><option>Temporada {season.replace("-", "/")}</option></select>
          <Segmented label="Escala" value={scale} onChange={setScale} options={[["each", "Normalizado por 90'"], ["total", "Totales"]]} />
          <Segmented label="Categoría" value={topic} onChange={setTopic} options={TOPICS} />
        </div>
      </div>
      <div className="empty:hidden"><SimulatedBanner metrics={["xg", "xga", "psxg", "ppda", "fieldTilt", "possession", "progressivePasses"]}>Parte de estas métricas son datos simulados</SimulatedBanner></div>

      {rows.length > 0 && <>
      <div className="grid grid-cols-1 gap-4 empty:hidden xl:grid-cols-2">
        {on("xg") && <GoalsChart rows={rows} each={each} />}
        {on("xg") && <PointsChart rows={rows} wide title="Puntos reales vs puntos esperados (xPts)" />}
        {on("xg", "defence") && <AttackDefence rows={rows} choose />}
        {on("press") && <PressureChart rows={rows} />}
      </div>
      <div className={`${fours} empty:hidden`}>
        {on("ball") && <Ranking rows={rows} kind="possession" />}
        {on("press") && <Ranking rows={rows} kind="pressure" />}
        {on("xg") && <Ranking rows={rows} kind="finishing" />}
        {on("defence") && <Ranking rows={rows} kind="prevented" />}
      </div>
      <div className="grid grid-cols-1 gap-4 empty:hidden xl:grid-cols-2">
        {on("xg") && (
          <PairedBars title="Goles esperados (xG) vs goles reales por equipo" note={[each ? "Por 90'" : "Totales", note(["xg"])].filter(Boolean).join(" • ")}
            rows={rows.toSorted((a, b) => order(b) - order(a))}
            action={<select aria-label="Ordenar goles" className={select} value={goalsBy} onChange={(e) => setGoalsBy(e.target.value as typeof goalsBy)}><option value="goals">Por goles reales</option><option value="xg">Por xG</option><option value="gap">Por diferencia</option></select>}
            series={[
              { name: "Goles reales", short: "Goles", color: "var(--color-home)", value: goals, show: (n) => (each ? decimal(n, 2) : String(n)), top: topGoals },
              { name: "xG Goles esperados", short: "xG", color: "var(--color-mint)", value: xg, show: (n) => decimal(n, each ? 2 : 1), top: topGoals },
            ]}
            last={{ name: "G − xG", cell: (r) => <Delta value={goals(r) - xg(r)} digits={each ? 2 : 1} /> }} />
        )}
        {on("ball") && (
          <PairedBars title="Posesión (%) y pases progresivos por 90 minutos" note={["Cada barra tiene su propia escala", note(["possession", "progressivePasses"])].filter(Boolean).join(" • ")}
            rows={rows.toSorted((a, b) => b[ballBy] - a[ballBy])}
            action={<select aria-label="Ordenar posesión" className={select} value={ballBy} onChange={(e) => setBallBy(e.target.value as typeof ballBy)}><option value="possession">Por posesión</option><option value="progressive">Por pases progresivos</option></select>}
            series={[
              { name: "Posesión (%)", short: "Pos. %", color: "var(--color-home)", value: (r) => r.possession, show: (n) => decimal(n), top: 100 },
              { name: "Pases progresivos / 90'", short: "Pases", color: "var(--color-away)", value: (r) => r.progressive, show: (n) => decimal(n), top: Math.max(...progressive) * 1.2 },
            ]} />
        )}
      </div>
      <div className={`${fours} empty:hidden`}>
        {on("defence") && <Ranking rows={rows} kind="cleanSheets" />}
        {on() && <Ranking rows={rows} kind="last5" />}
        {on() && <Ranking rows={rows} kind="btts" />}
        {on() && <Ranking rows={rows} kind="over25" />}
      </div>
      </>}
      <AdvancedTable rows={all} league={name} each={each} />
    </div>
  );
}
