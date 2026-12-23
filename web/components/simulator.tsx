"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { decimal, percent } from "@/lib/format";
import { kitOf, shortName } from "@/lib/kits";
import { leagueByCode } from "@/lib/leagues";
import { contributions, type Lineup } from "@/lib/lineup";
import { simulate, topScores } from "@/lib/markets";
import {
  boxScore, matchEvents, momentum, playerKey, ratings, SIDES, tacticalGoals, tacticalMatrix, xgDensity,
  type Backtest, type MatchEvent, type Score, type Side, type Tactic,
} from "@/lib/match-sim";
import { surname } from "@/lib/players";

import type { Result } from "@/lib/stats";
import type { Match, Matrix, Probabilities } from "@/lib/types";
import { Kickoff } from "./clock";
import { BallIcon, BoltIcon, CardIcon, DownloadIcon, RepeatIcon } from "./icons";
import { Kit } from "./kit";
import { LeagueLogo } from "./league-logo";
import { Shirt } from "./lineups";
import { MatchHead } from "./match-head";
import { MatchTabs } from "./match-tabs";
import { SimulationReport } from "./simulation-report";
import { buttonClass, quietButtonClass, ResultBar, Segmented, SimulatedBanner } from "./ui";

export const TIMES = 10000;
const LENGTH = { fast: 1500, visual: 14000 };
const count = (n: number) => n.toLocaleString("en-US");
const minuteText = (n: number) => `${String(Math.floor(n)).padStart(2, "0")}:00`;
const TABS = [["lineups", "Alineaciones"], ["odds", "Probabilidades"], ["stats", "Estadísticas"], ["history", "Historial"]] as const;
type Tab = (typeof TABS)[number][0];
type Tactics = Record<Side, Tactic>;

export type Run = {
  counts: Matrix; score: Score; share: number; single: boolean; events: MatchEvent[]; marks: Map<string, number>; saves: Score;
  box: ReturnType<typeof boxScore>; momentum: number[]; density: Record<Side, { x: number; y: number }[]>; lambdas: Score;
};

/** Suma de las casillas de la matriz que cumplen la condicion, de 0 a 1. */
export const shareOf = (m: Matrix, when: (h: number, a: number) => boolean) => {
  let [yes, all] = [0, 0];
  m.forEach((row, h) => row.forEach((n, a) => { all += n; if (when(h, a)) yes += n; }));
  return yes / all;
};

function play(xi: readonly [Lineup, Lineup], matrix: Matrix, lambdas: Score, ball: number, single: boolean): Run {
  const random = Math.random;
  const counts = simulate(matrix, TIMES);
  // Rapida: el marcador mas frecuente, solo como ejemplo de partido. Minuto a minuto: un partido cualquiera de los simulados.
  const { home, away } = topScores(single ? simulate(counts, 1) : counts, 1)[0];
  const score = { home, away };
  const events = matchEvents(xi, score, random);
  const box = boxScore(ball, lambdas, score, events, random);
  return {
    counts, score, single, events, box, lambdas, share: counts[home][away] / TIMES,
    marks: ratings(xi, events, score, random), momentum: momentum(events, lambdas.home, lambdas.away, random),
    saves: { home: box.away.onTarget - away, away: box.home.onTarget - home },
    density: { home: xgDensity(lambdas.home, TIMES, random), away: xgDensity(lambdas.away, TIMES, random) },
  };
}

export function Simulator({ match, matrix: base, xi, forms, ball, venue, records, meetings }: {
  match: Match & { forecast: Probabilities }; matrix: Matrix; xi: readonly [Lineup, Lineup]; forms: [Result[], Result[]];
  ball: number; venue: string; records: [Backtest, Backtest]; meetings: Match[];
}) {
  const [phase, setPhase] = useState<"ready" | "running" | "done">("ready");
  const [progress, setProgress] = useState(0);
  const [run, setRun] = useState<Run>();
  const [mode, setMode] = useState<"fast" | "visual">("fast");
  const [tuning, setTuning] = useState(false);
  const [tactics, setTactics] = useState<Tactics>({ home: "balanced", away: "balanced" });
  const [tab, setTab] = useState<Tab>("lineups");
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const f = match.forecast;
  const [home, away] = [shortName(match.home.name), shortName(match.away.name)];
  const codes = { home: kitOf(match.home.name).code, away: kitOf(match.away.name).code };
  const neutral = tactics.home === "balanced" && tactics.away === "balanced";
  const matrix = neutral ? base : tacticalMatrix(f.lambda_home, f.lambda_away, tactics.home, tactics.away);
  const lambdas = tacticalGoals(f.lambda_home, f.lambda_away, tactics.home, tactics.away);

  const start = () => {
    cancelAnimationFrame(frame.current);
    setRun(play(xi, matrix, lambdas, ball, mode === "visual"));
    setPhase("running");
    setProgress(0);
    setTab("lineups");
    const length = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : LENGTH[mode];
    const began = performance.now();
    const tick = (now: number) => {
      const done = length ? Math.min(1, Math.max(0, now - began) / length) : 1;
      setProgress(done);
      if (done < 1) frame.current = requestAnimationFrame(tick);
      else { setPhase("done"); setTab("stats"); }
    };
    frame.current = requestAnimationFrame(tick);
  };

  const minute = progress * 90;
  const seen = run ? run.events.filter((e) => phase === "done" || e.minute <= minute) : [];
  const goals = (side: Side) => seen.filter((e) => e.type === "goal" && e.side === side).length;
  const done = phase === "done" && run;
  // En la rapida se ensenan las medias: el marcador mas frecuente se queda corto de goles y parece un pronostico.
  const average = phase !== "ready" && run && !run.single;
  const scoreText = average ? `${decimal(run.lambdas.home)} — ${decimal(run.lambdas.away)}` : `${goals("home")} — ${goals("away")}`;
  const outcomes = run && ([["home", `Gana ${codes.home}`, shareOf(run.counts, (h, a) => h > a)], ["draw", "Empate", shareOf(run.counts, (h, a) => h === a)], ["away", `Gana ${codes.away}`, shareOf(run.counts, (h, a) => h < a)]] as const);
  const badge = done && <span className="rounded-lg border border-mint/40 bg-mint/10 px-3 py-1 text-xs font-semibold whitespace-nowrap text-mint">{run.single ? "90:00 • FINAL SIMULADO" : `${count(TIMES)} PARTIDOS SIMULADOS`}</span>;

  const report = () => {
    if (!run) return;
    const line = (e: MatchEvent) => `  ${e.minute}' ${{ goal: "Gol", card: "Amarilla", chance: "Ocasión" }[e.type]}: ${e.player.name} (${e.side === "home" ? home : away})`;
    const text = [
      `Proyecto FP: simulación de ${home} - ${away}`, `Goles esperados (media): ${decimal(run.lambdas.home, 2)} - ${decimal(run.lambdas.away, 2)}`, `${run.single ? "Partido al azar" : "Marcador más frecuente"}: ${run.score.home}-${run.score.away} (${decimal(run.share * 100)}% de ${count(TIMES)})`, "",
      `Gana ${home}: ${percent(shareOf(run.counts, (h, a) => h > a))}`, `Empate: ${percent(shareOf(run.counts, (h, a) => h === a))}`, `Gana ${away}: ${percent(shareOf(run.counts, (h, a) => h < a))}`,
      `Más de 2.5 goles: ${percent(shareOf(run.counts, (h, a) => h + a > 2))}`, `Ambos marcan: ${percent(shareOf(run.counts, (h, a) => h > 0 && a > 0))}`, "",
      "Marcadores más frecuentes:", ...topScores(run.counts, 10).map((s) => `  ${s.home}-${s.away}: ${decimal((s.p / TIMES) * 100)}%`), "",
      `Jugadas de ejemplo para un ${run.score.home}-${run.score.away} (inventadas por la simulación):`, ...run.events.map(line), "",
      "Los marcadores salen de nuestro modelo. Quién marca, los minutos, las tarjetas y demás estadísticas son datos simulados.",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: `simulacion-${codes.home}-${codes.away}.txt`.toLowerCase() }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const eventList = (side: Side) => seen.filter((e) => e.side === side && e.type !== "chance").map((e) => (
    <span key={e.minute} className="inline-flex items-center gap-1.5 whitespace-nowrap">{e.type === "goal" ? <BallIcon size={14} /> : <CardIcon size={13} />}{surname(e.player.name)} {e.minute}&apos;</span>
  ));

  const result = [["home", `Gana ${codes.home}`, shareOf(matrix, (h, a) => h > a)], ["draw", "Empate", shareOf(matrix, (h, a) => h === a)], ["away", `Gana ${codes.away}`, shareOf(matrix, (h, a) => h < a)]] as const;
  const action = (
    <button type="button" onClick={start} disabled={phase === "running"} className={`${buttonClass} h-12 w-full px-2 text-[13px] whitespace-nowrap`}>
      {phase === "ready" ? <><BoltIcon size={18} />SIMULAR PARTIDO (90 MIN)</> : phase === "running" ? "Simulando…" : <><RepeatIcon size={17} />SIMULAR OTRA VEZ ({count(TIMES)} partidos)</>}
    </button>
  );
  const option = (on: boolean, text: string, act: () => void, extra?: string) => (
    <li><button type="button" aria-pressed={on} onClick={act} className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-white/5 ${on ? "font-medium" : "text-soft"}`}>
      <span className={`size-1.5 shrink-0 rounded-full ${on ? "bg-home" : "bg-dim"}`} />{text}{on && extra}</button></li>
  );

  return (
    <>
      <MatchTabs match={match} page="simulator" score={phase === "ready" ? undefined : scoreText} badge={badge} />
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
          <Link href={`/partidos/${match.id}`} className="text-home hover:underline">← Volver al partido</Link>
          <span className="flex items-center gap-2 text-soft"><LeagueLogo slug={leagueByCode(match.season.competition.code).slug} size={22} />
            {match.season.competition.name.toUpperCase()}{match.matchday && ` • JORNADA ${match.matchday}`} — SIMULADOR DE PARTIDO IA</span>
          <span className="sm:ml-auto"><SimulatedBanner metrics={["matchEvents"]}>Marcadores: modelo • Onces: {match.status === "finished" ? "los del partido" : "los del último partido"} • Jugadas y notas: datos simulados</SimulatedBanner></span>
        </div>

        <MatchHead match={match} forms={forms} foot={phase === "ready" ? (
          <>{venue && `${venue} • `}<Kickoff iso={match.kickoff_at} precise={match.kickoff_precision === "time"} /> • Estado: Listo para simular</>
        ) : done && !run.single ? (
          <div className="grid gap-2">
            <p className="flex flex-wrap items-center justify-center gap-2"><span>Marcadores más frecuentes:</span>
              {topScores(run.counts, 4).map((s) => <span key={`${s.home}-${s.away}`} className="rounded-md bg-raised px-2 py-1 whitespace-nowrap"><b className="font-semibold text-text">{s.home}-{s.away}</b> {decimal((s.p / TIMES) * 100)}%</span>)}
              <a href="#marcadores" className="text-home hover:underline">Ver todos</a></p>
            <p>Los goles esperados son la media de todos los partidos simulados. Cada marcador exacto, por separado, es poco probable.</p>
          </div>
        ) : (
          <div className="grid items-center gap-x-6 gap-y-2 lg:grid-cols-[1fr_auto_1fr]">
            <span className="flex min-h-5 flex-wrap gap-x-4 gap-y-1 max-lg:justify-center">{!average && eventList("home")}</span>
            <span>{done ? `Un partido al azar: sale en el ${decimal(run.share * 100)}% de ${count(TIMES)} simulaciones` : `${count(Math.round(progress * TIMES))} de ${count(TIMES)} simulaciones`}</span>
            <span className="flex min-h-5 flex-wrap gap-x-4 gap-y-1 max-lg:justify-center lg:justify-end">{!average && eventList("away")}</span>
          </div>
        )}>
          <p className={`text-5xl font-bold whitespace-nowrap ${average ? "max-sm:text-2xl" : "max-sm:text-3xl"}`} aria-live="polite">{scoreText}</p>
          {average && <p className="mt-1 text-[13px] text-soft">Goles esperados</p>}
          {done && !run.single && outcomes && (
            <div className="mx-auto mt-3 w-[300px] max-sm:w-[122px]">
              <p className="mb-1.5 flex justify-between gap-2 text-[13px] text-soft max-sm:text-[11px]">{outcomes.map(([k, name, p]) => <span key={k}>{k !== "draw" && <span className="max-sm:hidden">Gana </span>}{k === "draw" ? name : codes[k]} <b className="block text-base text-text max-sm:text-sm">{percent(p)}</b></span>)}</p>
              <ResultBar parts={[[outcomes[0][2], "bg-home"], [outcomes[1][2], "bg-draw"], [outcomes[2][2], "bg-away"]]} />
            </div>
          )}
          {done ? <p className={`mt-3 ${average ? "max-sm:hidden" : ""}`}>{badge}</p> : <p className="mt-1.5 text-soft">{minuteText(minute)}<span className="block text-xs font-medium text-home">MINUTO {Math.floor(minute)}</span></p>}
        </MatchHead>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[270px_minmax(0,1fr)_270px]">
          <Squad xi={xi[0]} side="home" run={done ? run : undefined} lambda={lambdas.home} />
          <div className="flex min-w-0 flex-col gap-4 max-xl:order-first max-xl:md:col-span-2">
            <div className={`relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-[linear-gradient(90deg,#0c1730,#0c2a2a)] xl:min-h-[610px] xl:items-center xl:justify-center ${phase === "running" ? "shadow-press" : ""}`}>
              <Turf xi={xi} events={seen} players={phase !== "done" || tab === "lineups"} covered={phase !== "running" && !(phase === "done" && tab === "lineups")} />
              {phase === "running" ? (
                <div className="z-10 m-4 grid w-[min(340px,calc(100%-2rem))] gap-3 self-center rounded-2xl border border-active bg-raised/85 p-5 text-center backdrop-blur-sm">
                  <p className="text-4xl font-bold">{minuteText(minute)}</p>
                  <span className="h-1.5 overflow-hidden rounded-full bg-ink"><span className="block h-full rounded-full bg-home" style={{ width: `${progress * 100}%` }} /></span>
                  <p className="text-[13px] text-soft">{count(Math.round(progress * TIMES))} partidos</p>
                </div>
              ) : phase === "done" && tab === "lineups" ? null : (
                <div className="z-10 grid gap-4 border-active bg-raised/95 p-5 max-xl:border-t xl:my-4 xl:w-[350px] xl:rounded-2xl xl:border xl:shadow-glow">
                  {tab === "lineups" && (
                    <>
                      <div className="text-center"><h2 className="text-base">SIMULADOR IA — MONTE CARLO</h2><p className="mt-1 text-[13px] text-soft">Simular {count(TIMES)} partidos con el modelo de Proyecto FP</p></div>
                      {action}
                      <ul className="grid gap-0.5 border-t border-white/[0.06] pt-3">
                        {option(mode === "fast", "Simulación rápida (90 minutos)", () => setMode("fast"), " — Seleccionado")}
                        {option(mode === "visual", "Simular minuto a minuto (Visual)", () => setMode("visual"), " — Seleccionado")}
                        {option(tuning, "Ajustes tácticos del modelo", () => setTuning(!tuning))}
                        {option(false, `Ver probabilidades previas (xG: ${decimal(f.lambda_home)} - ${decimal(f.lambda_away)})`, () => setTab("odds"))}
                      </ul>
                      {tuning && (
                        <div className="grid gap-2 rounded-xl border border-line p-3">
                          {SIDES.map((side) => (
                            <div key={side} className="grid gap-1 text-[13px]"><span className="text-soft">{side === "home" ? home : away}</span>
                              <Segmented label={`Táctica de ${side === "home" ? home : away}`} value={tactics[side]} onChange={(t) => setTactics({ ...tactics, [side]: t })} options={[["defend", "Defensiva"], ["balanced", "Normal"], ["attack", "Ofensiva"]]} /></div>
                          ))}
                          <p className="text-xs text-soft">Goles esperados: {decimal(lambdas.home)} - {decimal(lambdas.away)}. Ajuste orientativo, sin validar.</p>
                        </div>
                      )}
                      <p className="justify-self-center rounded-full border border-line px-3 py-1 text-xs text-soft">Modelo Poisson • {count(TIMES)} iteraciones listas</p>
                    </>
                  )}
                  {tab === "odds" && (
                    <>
                      <h2 className="text-center text-base">PROBABILIDADES PREVIAS</h2>
                      <div><p className="mb-2 flex justify-between text-sm">{result.map(([k, name, p]) => <span key={k} className="text-soft">{name} <b className="text-text">{percent(p)}</b></span>)}</p>
                        <ResultBar parts={[[result[0][2], "bg-home"], [result[1][2], "bg-draw"], [result[2][2], "bg-away"]]} /></div>
                      <dl className="grid text-sm [&_div]:flex [&_div]:justify-between [&_div]:border-t [&_div]:border-white/[0.06] [&_div]:py-2 [&_dt]:text-soft">
                        <div><dt>Goles esperados</dt><dd>{decimal(lambdas.home, 2)} - {decimal(lambdas.away, 2)}</dd></div>
                        <div><dt>Más de 1.5 goles</dt><dd>{percent(shareOf(matrix, (h, a) => h + a > 1))}</dd></div>
                        <div><dt>Más de 2.5 goles</dt><dd>{percent(shareOf(matrix, (h, a) => h + a > 2))}</dd></div>
                        <div><dt>Ambos marcan</dt><dd>{percent(shareOf(matrix, (h, a) => h > 0 && a > 0))}</dd></div>
                      </dl>
                      {action}
                    </>
                  )}
                  {tab === "stats" && (done ? <Console run={run} names={[home, away]} codes={codes} action={action} matchId={match.id} onHistory={() => setTab("history")} />
                    : <><p className="text-center text-sm text-soft">Simula el partido para ver sus estadísticas.</p>{action}</>)}
                  {tab === "history" && (
                    <>
                      <h2 className="text-center text-base">ÚLTIMOS ENFRENTAMIENTOS</h2>
                      {meetings.length ? <ul className="text-sm">{meetings.map((m) => (
                        <li key={m.id} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 border-t border-white/[0.06] py-2"><span className="truncate text-right">{shortName(m.home.name)}</span><span className="figures">{m.home_goals} - {m.away_goals}</span><span className="truncate">{shortName(m.away.name)}</span></li>
                      ))}</ul> : <p className="text-center text-sm text-soft">Sin enfrentamientos guardados desde 2010.</p>}
                      {action}
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="card flex justify-start gap-2 overflow-x-auto p-3 sm:justify-center">
              {TABS.map(([id, name]) => (
                <button key={id} type="button" aria-pressed={tab === id} disabled={phase === "running"} onClick={() => setTab(id)}
                  className={`h-9 shrink-0 rounded-lg border px-3.5 text-[13px] font-medium uppercase transition-colors ${tab === id ? "border-home/70 bg-[#1c2a4d]" : "border-line text-soft hover:border-active hover:text-text"}`}>{name}</button>
              ))}
            </div>
          </div>
          <Squad xi={xi[1]} side="away" run={done ? run : undefined} lambda={lambdas.away} />
        </div>

        {done && (
          <SimulationReport run={run} names={{ home, away }} records={records}>
            <button type="button" onClick={() => { start(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={quietButtonClass}><RepeatIcon size={15} />Simular otra vez</button>
            <button type="button" onClick={report} className={quietButtonClass}><DownloadIcon size={15} />Exportar Reporte IA</button>
            <Link href={`/partidos/${match.id}`} className={quietButtonClass}>← Volver al partido</Link>
          </SimulationReport>
        )}
      </div>
    </>
  );
}

function Squad({ xi, side, run, lambda }: { xi: Lineup; side: Side; run?: Run; lambda: number }) {
  const likely = contributions(xi, lambda).sort((a, b) => b.goal - a.goal).slice(0, 3);
  return (
    <section className="card flex flex-col overflow-hidden">
      <h2 className="flex h-12 items-center gap-2.5 border-b border-white/[0.06] px-4 text-sm uppercase"><Kit team={xi.team} size={24} />{shortName(xi.team)} • {xi.formation}</h2>
      <ul className="flex flex-1 flex-col">
        {xi.starters.map((p) => {
          const own = run?.events.filter((e) => e.side === side && e.player === p && e.type !== "chance") ?? [];
          const assists = run?.events.filter((e) => e.assist === p).length ?? 0;
          return (
            <li key={p.id} title={p.name} className="flex min-h-10.5 flex-1 items-center gap-2 border-b border-white/[0.06] px-4 text-[13px]">
              <span className="w-5 text-right text-soft">{p.number}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{surname(p.name)} <span className="font-normal text-soft">({p.role})</span></span>
              {run ? (
                <>
                  <span className="flex items-center gap-1 text-xs text-soft">
                    {own.map((e) => <span key={e.minute} className="flex items-center gap-0.5">{e.type === "goal" ? <BallIcon size={12} /> : <CardIcon size={12} />}{e.minute}&apos;</span>)}
                    {assists > 0 && `${assists} asist.`}{p.role === "POR" && `${run.saves[side]} atajadas`}
                  </span>
                  <span className="figures w-7 text-right text-sm">{decimal(run.marks.get(playerKey(side, p))!)}</span>
                </>
              ) : (
                <span className="text-xs whitespace-nowrap text-soft" title="Goles y partidos jugados esta temporada"><span className={p.totals.goals ? "font-semibold text-text" : ""}>{p.totals.goals} G</span> • {p.totals.played} PJ</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="px-4 py-3 text-xs leading-relaxed text-soft">
        {run ? <><span className="block font-medium text-text">Goleadores probables</span>{likely.map((c) => `${surname(c.player.name)} (${percent(c.goal)})`).join(", ")}</>
          : <><span className="block font-medium text-text">Suplentes</span>{xi.bench.map((p) => surname(p.name)).join(", ")}</>}
      </p>
    </section>
  );
}

/** Campo desde arriba. Con el panel delante, las jugadas se reparten por los lados para que se vean. */
function Turf({ xi, events, players, covered }: { xi: readonly [Lineup, Lineup]; events: MatchEvent[]; players: boolean; covered: boolean }) {
  const marks = SIDES.flatMap((half) => {
    // El local ataca hacia la derecha: sus goles y las faltas del visitante caen en ese lado.
    const own = events.filter((e) => e.type !== "chance" && (e.type === "goal") === (e.side === (half === "home" ? "away" : "home")));
    return own.map((e, i) => ({ e, x: (half === "home" ? 0 : 74) + 6 + ((i * 9) % 14), y: ((i + 0.5) / own.length) * 80 + 10 }));
  });
  const show = players && events.length === 0 || players && !covered;
  return (
    <div aria-hidden className={`inset-0 aspect-[105/68] xl:absolute xl:aspect-auto xl:h-full xl:w-full relative xl:!absolute`}>
      <svg viewBox="0 0 105 68" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <g fill="none" stroke="rgb(45 212 191 / .28)" strokeWidth="1.5">
          {["M1 1H104V67H1Z", "M52.5 1V67", "M1 14H17.5V54H1", "M104 14H87.5V54H104", "M1 25H6.5V43H1", "M104 25H98.5V43H104", "M17.5 27Q22 34 17.5 41", "M87.5 27Q83 34 87.5 41"].map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
          <ellipse cx="52.5" cy="34" rx="9" ry="9" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {show && xi.flatMap((team, i) => team.starters.map((p) => (
        <span key={`${i}-${p.id}`} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${i ? 100 - p.x * 0.5 : p.x * 0.5}%`, top: `${i ? 100 - p.y : p.y}%` }}><Shirt team={team.team} number={p.number} size={28} /></span>
      )))}
      {covered && !show && marks.map(({ e, x, y }) => (
        <span key={`${e.side}-${e.minute}`} className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 text-xs text-text/80" style={{ left: `${x}%`, top: `${y}%` }}>
          {e.type === "goal" ? <BallIcon size={20} /> : <CardIcon size={18} />}{e.minute}&apos;
        </span>
      ))}
    </div>
  );
}

function Console({ run, names, codes, action, matchId, onHistory }: {
  run: Run; names: [string, string]; codes: Record<Side, string>; action: React.ReactNode; matchId: number; onHistory: () => void;
}) {
  const { home: h, away: a } = run.box;
  const rows: [string, string | number, string | number][] = [
    ["Posesión", `${h.possession}%`, `${a.possession}%`], ["Remates (al arco)", `${h.shots} (${h.onTarget})`, `${a.shots} (${a.onTarget})`],
    ["Goles esperados (xG)", decimal(h.xg, 2), decimal(a.xg, 2)], ["Tiros de esquina", h.corners, a.corners],
    ["Faltas cometidas", h.fouls, a.fouls], ["Tarjetas amarillas", h.yellow, a.yellow], ["Tarjetas rojas", 0, 0],
  ];
  const link = "flex items-center gap-2.5 rounded px-1 text-left text-[13px] text-soft transition-colors hover:text-text before:size-1.5 before:shrink-0 before:rounded-full before:bg-home";
  return (
    <>
      <div className="text-center"><h2 className="text-base">{run.single ? "SIMULACIÓN COMPLETADA — 90:00" : `PARTIDO DE EJEMPLO: ${run.score.home} - ${run.score.away}`}</h2>
        {!run.single && <p className="mt-1 text-[13px] text-soft">Jugadas y notas simuladas para el marcador más frecuente ({decimal(run.share * 100)}%). No es un pronóstico.</p>}</div>
      <table className="w-full text-sm">
        <thead><tr className="border-t border-white/[0.06]"><th className="pt-3 pb-1 text-left font-semibold">{names[0]}</th><th><span className="sr-only">Dato</span></th><th className="pt-3 pb-1 text-right font-semibold">{names[1]}</th></tr></thead>
        <tbody>{rows.map(([name, x, y]) => <tr key={name} className="h-7.5"><td className="figures">{x}</td><th scope="row" className="text-center text-[13px] font-normal text-soft">{name}</th><td className="figures text-right">{y}</td></tr>)}</tbody>
      </table>
      <p className="flex justify-between border-t border-white/[0.06] pt-3 text-[13px] text-soft">
        <span>Gana {codes.home}: <b className="text-text">{percent(shareOf(run.counts, (x, y) => x > y))}</b></span><span>Empate: <b className="text-text">{percent(shareOf(run.counts, (x, y) => x === y))}</b></span><span>Gana {codes.away}: <b className="text-text">{percent(shareOf(run.counts, (x, y) => x < y))}</b></span>
      </p>
      {action}
      <div className="grid gap-2 border-t border-white/[0.06] pt-3">
        <a href="#momentum" className={link}>Ver desglose de goles y jugadas</a>
        <button type="button" onClick={onHistory} className={link}>Comparar con partidos anteriores</button>
        <a href="#analisis" className={link}>Predicciones del modelo Monte Carlo</a>
        <Link href={`/partidos/${matchId}`} className="px-1 text-[13px] text-soft hover:text-text">← Volver al análisis del partido</Link>
      </div>
    </>
  );
}

