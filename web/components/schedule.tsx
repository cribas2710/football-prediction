"use client";
import { useState, type ReactNode } from "react";
import { dayKey, dayName, decimal, percent, shiftDay } from "@/lib/format";
import { useFavourites } from "@/lib/favourites";
import { DEFAULT_LEAGUE, leagueByCode, leagueBySlug } from "@/lib/leagues";
import { isFinished, type Result } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { CalendarIcon, ChevronDown, ChevronLeft, ChevronRight, ListIcon } from "./icons";
import { LeagueLogo } from "./league-logo";
import { LeagueSelect } from "./league-select";
import { MatchLine, type View } from "./match-line";
import { useToday } from "./today";
import { Segmented, SimulatedBanner } from "./ui";

const VIEWS = [["percent", "% Probabilidades"], ["fair", "Cuota justa"], ["value", "Valor +EV"], ["totals", "Over / Under"], ["btts", "Ambos Anotan (BTTS)"]] as const;
const PAGE = 20;
const plural = (n: number) => `${n} ${n === 1 ? "partido" : "partidos"}`;
const arrow = "grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-panel text-soft transition-colors hover:border-active hover:text-text disabled:opacity-30";

export function Schedule({ matches, form, renderedAt }: { matches: Match[]; form: Record<number, Result[]>; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  const { ids: favourites } = useFavourites("matches");
  const [slug, setSlug] = useState<string | null>(DEFAULT_LEAGUE.slug);
  const [mode, setMode] = useState<"date" | "round">("date");
  const [view, setView] = useState<View>("percent");
  const [quick, setQuick] = useState<"all" | "live" | "favourites">("all");
  const [chosenDay, setChosenDay] = useState<string>();
  const [chosenRound, setChosenRound] = useState<number>();
  const [roundDay, setRoundDay] = useState<string>();
  const [page, setPage] = useState(0);

  const leagues = [...new Set(matches.map((m) => m.season.competition.code))].map(leagueByCode);
  const pool = slug ? matches.filter((m) => leagueByCode(m.season.competition.code).slug === slug) : matches;
  const dayOf = (m: Match) => dayKey(m.kickoff_at, zone);

  // Por fecha
  const byDay = Map.groupBy(pool, dayOf);
  const days = [...byDay.keys()].sort();
  const day = chosenDay ?? days.find((d) => d >= today) ?? days.at(-1) ?? today;
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 3));

  // Por jornada
  const byRound = Map.groupBy(pool.filter((m) => m.matchday !== null), (m) => m.matchday!);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);
  // La jornada con el proximo partido en su fecha: un aplazado no la retrasa.
  const round = chosenRound ?? pool.find((m) => dayOf(m) >= today && m.matchday)?.matchday ?? rounds.at(-1) ?? 1;
  const roundMatches = byRound.get(round) ?? [];
  const roundDays = [...new Set(roundMatches.map(dayOf))].sort();
  const span = (list: Match[]) => {
    const all = list.map(dayOf).sort();
    if (!all.length) return "";
    const text = (d: string) => dayName(d, { day: "numeric", month: "short" });
    return all[0] === all.at(-1) ? text(all[0]) : `${text(all[0])} — ${text(all.at(-1)!)}, ${all.at(-1)!.slice(0, 4)}`;
  };

  const byMode = mode === "date" ? byDay.get(day) ?? [] : roundMatches.filter((m) => !roundDay || dayOf(m) === roundDay);
  const live = pool.filter((m) => m.status === "live");
  const starred = pool.filter((m) => favourites.has(m.id));
  const list = quick === "live" ? live : quick === "favourites" ? starred : byMode;
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const shown = list.slice(page * PAGE, (page + 1) * PAGE);
  const groups = [...Map.groupBy(shown, (m) => `${m.season.competition.code}|${m.matchday}`)];

  const go = (change: () => void) => { change(); setQuick("all"); setPage(0); };
  const goDay = (d: string) => go(() => { setMode("date"); setChosenDay(d); });
  const goRound = (n: number) => go(() => { setMode("round"); setChosenRound(n); setRoundDay(undefined); });
  const [previousDay, nextDay] = [days.findLast((d) => d < day), days.find((d) => d > day)];
  const [previousRound, nextRound] = [rounds.findLast((r) => r < round), rounds.find((r) => r > round)];

  const chip = (label: ReactNode, on: boolean, act: () => void) => (
    <button type="button" aria-pressed={on} onClick={act}
      className={`h-8.5 shrink-0 rounded-full border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${on ? "border-active bg-[#1c2a4d] shadow-glow" : "border-line bg-panel text-soft hover:border-active hover:text-text"}`}>
      {label}
    </button>
  );
  const dayButton = (d: string, on: boolean, act: () => void, className = "") => (
    <button key={d} type="button" aria-pressed={on} onClick={act} aria-label={dayName(d, { weekday: "long", day: "numeric", month: "long" })}
      className={`grid h-13 shrink-0 place-content-center rounded-xl border px-3 text-center leading-tight transition-colors ${on ? "border-home/70 bg-[#1c2a4d] shadow-glow" : "border-line bg-panel hover:border-active"} ${byDay.has(d) || on ? "" : "text-soft"} ${className}`}>
      <span className="text-xs text-soft">{dayName(d, { weekday: "short" })}</span>
      <span className="text-sm font-semibold whitespace-nowrap">{dayName(d, on ? { day: "numeric", month: "short" } : { day: "numeric" })}{d === today && <span className="font-medium text-home"> • Hoy</span>}</span>
    </button>
  );

  return (
    <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Partidos</h1>
        <LeagueSelect leagues={leagues} value={slug} onChange={(s) => go(() => { setSlug(s); setChosenRound(undefined); setRoundDay(undefined); })} all />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.06] py-3">
        <Segmented label="Modo" value={mode} onChange={(m) => go(() => setMode(m))}
          options={[["date", <><CalendarIcon size={15} />Ver por fecha</>], ["round", <><ListIcon size={15} />Ver por jornada</>]]} />
        {slug ? (
          <div className="flex items-center gap-2 max-lg:order-last max-lg:w-full max-lg:justify-center">
            <button type="button" className={arrow} disabled={previousRound === undefined} onClick={() => goRound(previousRound!)} aria-label="Jornada anterior"><ChevronLeft size={16} /></button>
            <label className="relative flex items-center gap-2.5 rounded-lg px-2 py-0.5 focus-within:outline-2 focus-within:outline-home hover:bg-raised">
              <LeagueLogo slug={slug} size={30} />
              <span className="leading-tight">
                <span className="flex items-center gap-1.5 font-semibold whitespace-nowrap">Jornada {round} de {rounds.at(-1)}<ChevronDown size={14} className="text-soft" /></span>
                <span className="text-xs whitespace-nowrap text-soft">{span(roundMatches)}</span>
              </span>
              <select aria-label="Jornada" value={round} onChange={(e) => goRound(Number(e.target.value))} className="absolute inset-0 bg-raised opacity-0">
                {rounds.map((r) => <option key={r} value={r}>Jornada {r}</option>)}
              </select>
            </label>
            <button type="button" className={arrow} disabled={nextRound === undefined} onClick={() => goRound(nextRound!)} aria-label="Jornada siguiente"><ChevronRight size={16} /></button>
          </div>
        ) : <p className="text-[13px] text-soft">Elige una liga para ver sus jornadas</p>}
        <Segmented label="Datos" value={view} onChange={setView} options={VIEWS} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto">
          {mode === "date" ? (
            <>
              <button type="button" className={arrow} disabled={!previousDay} onClick={() => goDay(previousDay!)} aria-label="Día anterior con partidos"><ChevronLeft size={16} /></button>
              {week.map((d, i) => dayButton(d, d === day, () => goDay(d), i < 2 || i > 4 ? "max-sm:hidden" : ""))}
              <button type="button" className={arrow} disabled={!nextDay} onClick={() => goDay(nextDay!)} aria-label="Día siguiente con partidos"><ChevronRight size={16} /></button>
            </>
          ) : slug && (
            <>
              <button type="button" aria-pressed={!roundDay} onClick={() => go(() => setRoundDay(undefined))}
                className={`h-13 shrink-0 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${roundDay ? "border-line bg-panel text-soft hover:border-active" : "border-home/70 bg-[#1c2a4d] shadow-glow"}`}>Todos los días</button>
              {roundDays.map((d) => dayButton(d, d === roundDay, () => go(() => setRoundDay(d))))}
            </>
          )}
        </div>
        <div className="flex max-w-full gap-1.5 overflow-x-auto">
          {chip(`Todos (${mode === "round" && !slug ? 0 : byMode.length})`, quick === "all", () => go(() => {}))}
          {chip(`En vivo (${live.length})`, quick === "live", () => { setQuick("live"); setPage(0); })}
          {chip(<>Favoritos <span className="text-star">★</span> ({starred.length})</>, quick === "favourites", () => { setQuick("favourites"); setPage(0); })}
          {chip("Hoy", quick === "all" && mode === "date" && day === today, () => goDay(today))}
          {chip("Mañana", quick === "all" && mode === "date" && day === shiftDay(today, 1), () => goDay(shiftDay(today, 1)))}
        </div>
      </div>

      {view === "value" && <div><SimulatedBanner metrics={["odds"]}>Cuotas y +EV de ejemplo (datos simulados). No sirven para apostar.</SimulatedBanner></div>}

      {mode === "round" && !slug && quick === "all" ? (
        <Empty text="Elige una liga para ver sus jornadas." />
      ) : groups.length ? groups.map(([key, group]) => {
        const league = leagueByCode(group[0].season.competition.code);
        const played = pool.filter((m) => m.season.competition.code === group[0].season.competition.code && isFinished(m));
        const share = (when: (m: Match) => boolean) => percent(played.filter(when).length / (played.length || 1));
        const groupDays = [...new Set(group.map(dayOf))].sort();
        const date = groupDays.length === 1 ? dayName(groupDays[0], { weekday: "long", day: "numeric", month: "long" }) : span(group);
        return (
          <section key={key} className="card overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-gradient-to-b from-[#1a2747] to-[#121a30] px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <LeagueLogo slug={league.slug} size={36} />
                <div className="min-w-0"><h2 className="text-[15px] uppercase">{league.name}{group[0].matchday && ` — Jornada ${group[0].matchday}`}</h2>
                  <p className="text-[13px] text-soft">{league.country} • {plural(group.length)} • {date[0].toUpperCase() + date.slice(1)}</p></div>
              </div>
              {played.length > 0 && (
                <dl className="flex flex-wrap gap-x-4 text-[13px] text-soft [&_dd]:font-semibold [&_dd]:text-text [&_div]:flex [&_div]:gap-1.5" title="Media de la temporada">
                  <div><dt>Promedio goles:</dt><dd>{decimal(played.reduce((s, m) => s + m.home_goals! + m.away_goals!, 0) / played.length, 2)}</dd></div>
                  <div><dt>Over 2.5:</dt><dd>{share((m) => m.home_goals! + m.away_goals! > 2)}</dd></div>
                  <div><dt>BTTS:</dt><dd>{share((m) => m.home_goals! > 0 && m.away_goals! > 0)}</dd></div>
                </dl>
              )}
            </header>
            {group.map((m) => <MatchLine key={m.id} match={m} view={view} form={form} dated={quick !== "all" || mode === "round"} />)}
          </section>
        );
      }) : quick === "favourites" ? <Empty text="Aún no sigues ningún partido. Marca la estrella ☆ de cualquiera y aparecerá aquí." />
        : quick === "live" ? <Empty text="No hay partidos en juego." />
        : <Empty text="No hay partidos este día.">{nextDay && <button type="button" onClick={() => goDay(nextDay)} className="text-home hover:underline">Ir al {dayName(nextDay, { weekday: "long", day: "numeric", month: "long" })}</button>}</Empty>}

      {shown.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 text-[13px] text-soft">
          <span>Mostrando {plural(shown.length)}{slug && ` de ${leagueBySlug(slug).name}`}{quick === "all" && mode === "round" && ` • Jornada ${round}`}</span>
          {pages > 1 && (
            <span className="flex items-center gap-2">
              <button type="button" className={arrow} disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Página anterior"><ChevronLeft size={15} /></button>{page + 1}
              <button type="button" className={arrow} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} aria-label="Página siguiente"><ChevronRight size={15} /></button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const Empty = ({ text, children }: { text: string; children?: ReactNode }) => (
  <div className="card grid justify-items-center gap-3 px-5 py-14 text-center text-sm"><p>{text}</p>{children}</div>
);
