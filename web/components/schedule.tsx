"use client";
import { useState, type ReactNode } from "react";
import { calendar } from "@/lib/calendar";
import { dayName, decimal, percent, shiftDay } from "@/lib/format";
import { useFavourites } from "@/lib/favourites";
import { shortName } from "@/lib/kits";
import { DEFAULT_LEAGUE, leagueByCode, leagueBySlug } from "@/lib/leagues";
import { isFinished, type Result } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { CalendarIcon, ChevronDown, ChevronLeft, ChevronRight, CoinIcon, FlameIcon, ListIcon, PercentIcon, SwapIcon, UpDownIcon } from "./icons";
import { LeagueLogo } from "./league-logo";
import { LeagueSelect } from "./league-select";
import { MatchLine, type View } from "./match-line";
import { useToday } from "./today";
import { Segmented, SimulatedBanner } from "./ui";

const mark = "max-[1420px]:hidden";
const VIEWS = [
  ["percent", <><PercentIcon size={15} className={mark} />Probabilidades</>], ["fair", <><CoinIcon size={15} className={mark} />Cuota justa</>], ["value", <><FlameIcon size={15} className={mark} />Valor +EV</>],
  ["totals", <><UpDownIcon size={15} className={mark} />Over / Under</>], ["btts", <><SwapIcon size={15} className={mark} />Ambos Anotan (BTTS)</>],
] as const;
const VIEW_STYLE = "gap-1 [&>button+button]:relative [&>button+button]:before:absolute [&>button+button]:before:-left-[3px] [&>button+button]:before:h-4 [&>button+button]:before:w-px [&>button+button]:before:bg-line";
const PAGE = 20;
const plural = (n: number) => `${n} ${n === 1 ? "partido" : "partidos"}`;
const arrow = "grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-panel text-soft transition-colors hover:border-active hover:text-text disabled:opacity-30";

export function Schedule({ matches, form, renderedAt }: { matches: Match[]; form: Record<number, Result[]>; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  const { ids: favourites } = useFavourites("matches");
  const [slug, setSlug] = useState<string | null>(DEFAULT_LEAGUE.slug);
  const [mode, setMode] = useState<"date" | "round">("round");
  const [view, setView] = useState<View>("percent");
  const [quick, setQuick] = useState<"all" | "live" | "favourites">("all");
  const [chosenDay, setChosenDay] = useState<string>();
  const [chosenRound, setChosenRound] = useState<number>();
  const [roundDay, setRoundDay] = useState<string>();
  const [team, setTeam] = useState(0);
  const [page, setPage] = useState(0);

  const leagues = [...new Set(matches.map((m) => m.season.competition.code))].map(leagueByCode);
  const inLeague = slug ? matches.filter((m) => leagueByCode(m.season.competition.code).slug === slug) : matches;
  const teams = [...new Map(inLeague.map((m) => [m.home.id, shortName(m.home.name)]))].sort((a, b) => a[1].localeCompare(b[1], "es"));
  const pool = team ? inLeague.filter((m) => m.home.id === team || m.away.id === team) : inLeague;
  const { dayOf, byDay, days, byRound, rounds, nextDay: comingDay, nextRound: comingRound } = calendar(pool, today, zone);

  // Por fecha
  const day = chosenDay ?? comingDay;

  // Por jornada
  const round = chosenRound ?? comingRound;
  const roundMatches = byRound.get(round) ?? [];
  const roundDays = [...new Set(roundMatches.map(dayOf))].sort();
  // La misma tira de dias en los dos modos: en jornada, centrada en su primer dia y con sus dias encendidos.
  const anchor = mode === "date" ? day : roundDay ?? roundDays[0] ?? day;
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(anchor, i - 3));
  const lit = (d: string) => (mode === "date" ? d === day : roundDay ? d === roundDay : roundDays.includes(d));
  const pick = (d: string) => (mode === "round" && roundDays.includes(d) ? go(() => setRoundDay(d === roundDay ? undefined : d)) : goDay(d));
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
      {on ? (
        <><span className="text-sm font-semibold whitespace-nowrap first-letter:uppercase">{dayName(d, { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}</span>
          <span className="text-xs text-soft">{d === today ? "Hoy" : plural(byDay.get(d)?.length ?? 0)}</span></>
      ) : (
        <><span className="text-xs text-soft">{dayName(d, { weekday: "short" })}</span><span className="text-sm font-semibold">{dayName(d, { day: "numeric" })}</span></>
      )}
    </button>
  );

  return (
    <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold">Partidos</h1>
          <p className="mt-0.5 text-[13px] text-soft">{plural(pool.filter((m) => m.status === "scheduled" || m.status === "postponed").length)} por jugar • {live.length} en vivo • {starred.length} {starred.length === 1 ? "seguido" : "seguidos"}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
        <LeagueSelect leagues={leagues} value={slug} onChange={(s) => go(() => { setSlug(s); setChosenRound(undefined); setRoundDay(undefined); setTeam(0); })} all />
        <select aria-label="Equipo" value={team} onChange={(e) => go(() => { setTeam(Number(e.target.value)); setRoundDay(undefined); })} className="h-10 rounded-xl border border-line bg-panel px-3 text-sm font-medium transition-colors hover:border-active">
          <option value={0}>Todos los equipos</option>{teams.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        </div>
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
        <Segmented label="Datos" value={view} onChange={setView} options={VIEWS} className={VIEW_STYLE} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto">
          <button type="button" className={arrow} disabled={mode === "date" ? !previousDay : previousRound === undefined} onClick={() => (mode === "date" ? goDay(previousDay!) : goRound(previousRound!))} aria-label={mode === "date" ? "Día anterior con partidos" : "Días de la jornada anterior"}><ChevronLeft size={16} /></button>
          {week.map((d, i) => dayButton(d, lit(d), () => pick(d), i < 2 || i > 4 ? "max-sm:hidden" : ""))}
          <button type="button" className={arrow} disabled={mode === "date" ? !nextDay : nextRound === undefined} onClick={() => (mode === "date" ? goDay(nextDay!) : goRound(nextRound!))} aria-label={mode === "date" ? "Día siguiente con partidos" : "Días de la jornada siguiente"}><ChevronRight size={16} /></button>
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
        const played = matches.filter((m) => m.season.competition.code === group[0].season.competition.code && isFinished(m));
        const share = (when: (m: Match) => boolean) => percent(played.filter(when).length / (played.length || 1));
        const groupDays = [...new Set(group.map(dayOf))].sort();
        const date = groupDays.length === 1 ? dayName(groupDays[0], { weekday: "long", day: "numeric", month: "long" }) : span(group);
        return (
          <section key={key} className="grid grid-cols-1 gap-2.5">
            <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl border border-home/45 bg-gradient-to-b from-[#22345f] to-[#17233f] px-4 py-3 shadow-glow sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <LeagueLogo slug={league.slug} size={36} />
                <div className="min-w-0"><h2 className="text-[15px] uppercase">{league.name}{group[0].matchday && ` — Jornada ${group[0].matchday}`}</h2>
                  <p className="text-[13px] text-soft">{league.country} • {plural(group.length)} {group.every((m) => m.status === "scheduled") && "programados "}• {date[0].toUpperCase() + date.slice(1)}</p></div>
              </div>
              {played.length > 0 && (
                <dl className="flex flex-wrap gap-x-4 text-[13px] text-soft sm:[&_div+div]:border-l sm:[&_div+div]:border-white/15 sm:[&_div+div]:pl-4 [&_dd]:font-semibold [&_dd]:text-text [&_div]:flex [&_div]:gap-1.5" title="Media de la temporada">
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
          <span className="flex items-center gap-2">
              <button type="button" className={arrow} disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Página anterior"><ChevronLeft size={15} /></button><span aria-current="page" className="grid size-9 place-items-center rounded-lg border border-active bg-[#1c2a4d] font-semibold text-text">{page + 1}</span>
              <button type="button" className={arrow} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} aria-label="Página siguiente"><ChevronRight size={15} /></button>
            </span>
        </div>
      )}
    </div>
  );
}

const Empty = ({ text, children }: { text: string; children?: ReactNode }) => (
  <div className="card grid justify-items-center gap-3 px-5 py-14 text-center text-sm"><p>{text}</p>{children}</div>
);
