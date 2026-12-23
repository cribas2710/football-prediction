"use client";
import type { ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { decimal, percent } from "@/lib/format";
import { kitOf } from "@/lib/kits";
import type { Backtest, MatchEvent, Side } from "@/lib/match-sim";
import { surname } from "@/lib/players";
import { note } from "@/lib/data-source";
import { BallIcon, CardIcon } from "./icons";
import { ExactScore } from "./match-blocks";
import { shareOf, TIMES, type Run } from "./simulator";
import { Panel } from "./ui";

const TICK = { fill: "var(--color-soft)", fontSize: 12 };
const box = "rounded-xl border border-active bg-raised px-3 py-2 text-[13px] shadow-glow";

export function SimulationReport({ run, names, records, children }: {
  run: Run; names: Record<Side, string>; records: [Backtest, Backtest]; children: ReactNode;
}) {
  const { counts, density, lambdas } = run;
  const curve = density.home.map((d, i) => ({ x: d.x, home: d.y, away: density.away[i].y }));
  const legend = (
    <span className="flex gap-4 text-[13px] text-soft">{(["home", "away"] as const).map((s) => <span key={s} className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${s === "home" ? "bg-home" : "bg-away"}`} />{names[s]}</span>)}</span>
  );
  const wave = run.momentum.map((v, t) => ({ t, home: Math.max(0, v), away: Math.min(0, v) }));
  const facts = [
    ["Prob. Over 1.5", percent(shareOf(counts, (h, a) => h + a > 1))], ["Prob. Over 2.5", percent(shareOf(counts, (h, a) => h + a > 2))],
    ["Ambos Anotan (BTTS)", percent(shareOf(counts, (h, a) => h > 0 && a > 0))], ["xG acumulado total", `${decimal(lambdas.home + lambdas.away, 2)} goles`],
  ];
  return (
    <section id="analisis" className="scroll-mt-32">
      <h2 className="my-3 text-[15px] text-soft">ANÁLISIS DEL MODELO Y VALIDACIÓN PREDICTIVA</h2>
      <div id="marcadores" className="scroll-mt-32">
        <ExactScore open matrix={counts.map((row) => row.map((n) => n / TIMES))} home={names.home} away={names.away}
          title="Marcadores simulados" note={`Frecuencia de cada marcador en ${TIMES.toLocaleString("en-US")} partidos`} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Curva de goles esperados (xG Monte Carlo)" note={["Líneas: media del modelo", note(["matchEvents"]) && "Forma de la curva: datos simulados"].filter(Boolean).join(" • ")} action={legend}>
          <div className="grid gap-4 px-3 py-4 sm:grid-cols-[minmax(0,1fr)_140px] sm:px-5">
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 290 }}>
                <AreaChart data={curve} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                  <CartesianGrid stroke="var(--color-line)" horizontal={false} />
                  <XAxis type="number" dataKey="x" domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={TICK} tickLine={false} axisLine={{ stroke: "var(--color-line)" }} />
                  <YAxis hide />
                  <Tooltip isAnimationActive={false} cursor={{ stroke: "var(--color-active)" }} content={({ active, payload, label }) => active && payload?.length ? (
                    <div className={box}><b>{decimal(Number(label), 2)} xG</b>{payload.map((p) => <span key={String(p.dataKey)} className="block text-soft">{names[p.dataKey as Side]}: densidad {decimal(Number(p.value), 2)}</span>)}</div>) : null} />
                  <Area dataKey="home" type="monotone" stroke="var(--color-home)" strokeWidth={2} fill="var(--color-home)" fillOpacity={0.25} isAnimationActive={false} />
                  <Area dataKey="away" type="monotone" stroke="var(--color-away)" strokeWidth={2} fill="var(--color-away)" fillOpacity={0.2} isAnimationActive={false} />
                  <ReferenceLine x={lambdas.home} stroke="var(--color-home)" strokeDasharray="5 4" /><ReferenceLine x={lambdas.away} stroke="var(--color-away)" strokeDasharray="5 4" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <dl className="grid content-center gap-4 max-sm:grid-cols-2">{facts.map(([k, v]) => <div key={k}><dt className="text-[13px] text-soft">{k}</dt><dd className="figures text-lg">{v}</dd></div>)}</dl>
          </div>
        </Panel>
        <Record names={names} records={records} />
      </div>

      <div className="mt-4">
        <Panel id="momentum" title="Línea de tiempo de momentum simulado" note={[`${run.single ? "Partido al azar" : "Partido de ejemplo"}: ${run.score.home}-${run.score.away}`, note(["matchEvents"])].filter(Boolean).join(" • ")} action={legend}>
          <div className="h-[250px] px-3 pt-4 sm:px-5">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 250 }}>
              <AreaChart data={wave} margin={{ top: 12, right: 12, bottom: 0, left: 12 }}>
                <CartesianGrid stroke="var(--color-line)" horizontal={false} />
                <XAxis type="number" dataKey="t" domain={[0, 90]} ticks={[0, 15, 30, 45, 60, 75, 90]} tickFormatter={(t) => `${t}'`} tick={TICK} tickLine={false} axisLine={false} />
                <YAxis hide domain={[-1.1, 1.1]} />
                <ReferenceLine y={0} stroke="var(--color-dim)" />
                <Area dataKey="home" type="monotone" stroke="var(--color-home)" strokeWidth={2} fill="var(--color-home)" fillOpacity={0.35} isAnimationActive={false} />
                <Area dataKey="away" type="monotone" stroke="var(--color-away)" strokeWidth={2} fill="var(--color-away)" fillOpacity={0.35} isAnimationActive={false} />
                {run.events.map((e) => (
                  <ReferenceDot key={e.minute} x={e.minute} y={run.momentum[e.minute]} shape={(p: { cx?: number; cy?: number }) => <Dot {...p} event={e} />} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ul className="grid gap-x-5 gap-y-2 px-4 py-4 text-[13px] sm:grid-cols-2 sm:px-5">
            {run.events.map((e) => (
              <li key={e.minute} className="flex items-center gap-2">
                <span className={`w-7 font-semibold ${e.side === "home" ? "text-home" : "text-away"}`}>{e.minute}&apos;</span>
                {e.type === "goal" ? <BallIcon size={14} /> : e.type === "card" ? <span className="w-3.5"><CardIcon /></span> : <span className="w-3.5 text-center text-soft">◎</span>}
                <span className="truncate">{e.type === "chance" ? `Ocasión clara: ${surname(e.player.name)}` : surname(e.player.name)}{e.type === "goal" && <span className="text-soft"> (xG {decimal(e.xg!, 2)}{e.assist && `, asist. ${surname(e.assist.name)}`})</span>}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="no-print mt-4 flex flex-wrap justify-center gap-2.5">{children}</div>
    </section>
  );
}

function Dot({ cx = 0, cy = 0, event }: { cx?: number; cy?: number; event: MatchEvent }) {
  if (event.type === "card") return <rect x={cx - 4.5} y={cy - 6} width={9} height={12} rx={1.5} fill="#facc15" stroke="var(--color-panel)" strokeWidth={1.5} />;
  return <circle cx={cx} cy={cy} r={event.type === "goal" ? 6 : 4.5} fill={event.type === "goal" ? "#f1f5f9" : "var(--color-dim)"} stroke={event.side === "home" ? "var(--color-home)" : "var(--color-away)"} strokeWidth={2.5} />;
}

/** Datos reales: lo que el modelo habria dicho 24 horas antes de cada partido de esta temporada. */
function Record({ names, records }: { names: Record<Side, string>; records: [Backtest, Backtest] }) {
  const last = [...new Map(records.flatMap((r) => r.last).map((g) => [g.match.id, g])).values()]
    .sort((a, b) => b.match.kickoff_at.localeCompare(a.match.kickoff_at)).slice(0, 5);
  return (
    <Panel title="Precisión histórica del modelo (Backtesting)" note="Resultados reales de esta temporada, recalculados con datos previos a cada partido">
      <div className="grid gap-3 px-4 pt-4 sm:grid-cols-2 sm:px-5">
        {records.map((r, i) => (
          <div key={i} className="rounded-xl border border-line bg-raised/50 px-4 py-3">
            <p className={`mb-1.5 text-sm font-medium ${i ? "text-away" : "text-home"}`}>{names[i ? "away" : "home"]}</p>
            <dl className="grid grid-cols-2 gap-2 text-xs text-soft [&_dd]:text-lg [&_dd]:font-semibold [&_dd]:text-text">
              <div><dd>{r.total ? percent(r.hits / r.total) : "–"}</dd><dt>Acierto 1X2 ({r.hits}/{r.total})</dt></div>
              <div><dd>{r.total ? percent(r.overs / r.total) : "–"}</dd><dt>Más/menos 2.5</dt></div>
            </dl>
          </div>
        ))}
      </div>
      <div className="relative overflow-x-auto px-4 py-3 sm:px-5">
        <table className="w-full text-[13px]">
          <caption className="sr-only">Últimos partidos del modelo</caption>
          <tbody>{last.map((g) => (
            <tr key={g.match.id} className="h-10 border-t border-white/[0.06] whitespace-nowrap first:border-0">
              <td>{kitOf(g.match.home.name).code} vs {kitOf(g.match.away.name).code}</td>
              <td className="px-2 text-soft">Predicho: <b className="font-semibold text-text">{g.predicted}</b></td>
              <td className="px-2 text-soft">Real: <b className="font-semibold text-text">{g.real}</b></td>
              <td className="text-right"><span className={`rounded-md px-2 py-1 text-xs font-medium ${g.hit ? "bg-mint/12 text-mint" : "bg-rose/12 text-rose"}`}>{g.hit ? (g.exact ? "✓ 1X2 y marcador" : "✓ 1X2") : "✕ Fallo"}</span></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Panel>
  );
}
