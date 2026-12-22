"use client";
import Link from "next/link";
import { bestValue, simulatedOdds } from "@/lib/advanced";
import { note } from "@/lib/data-source";
import { dayKey, dayName, decimal, fairOdds, percent, signed, timeOf } from "@/lib/format";
import { shortName } from "@/lib/kits";
import type { Result } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { Kit } from "./kit";
import { Star } from "./star";
import { Form, ResultBar } from "./ui";

export type View = "percent" | "fair" | "value" | "totals" | "btts";

const STATUS: Partial<Record<Match["status"], string>> = { postponed: "Aplazado", suspended: "Suspendido", cancelled: "Cancelado" };
const SIDE = { home: "Local", draw: "Empate", away: "Visitante" };
const chip = "rounded-md border border-line bg-white/[0.02] px-1.5 py-1 text-xs whitespace-nowrap";

export function MatchLine({ match: m, view = "percent", form, dated = false }: {
  match: Match; view?: View; form?: Record<number, Result[]>; dated?: boolean;
}) {
  const zone = useZone();
  const f = m.forecast;
  const [live, played] = [m.status === "live", m.status === "finished"];
  const odds = played ? null : simulatedOdds(m);
  const value = bestValue(odds);
  const name = `${m.home.name} - ${m.away.name}`;
  const team = (t: Match["home"], right = false) => (
    <span className={`flex min-w-0 items-center gap-2.5 ${right ? "" : "flex-row-reverse text-right"}`}>
      <Kit team={t.name} size={28} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{shortName(t.name)}</span>
        {form?.[t.id] && <span className={`mt-1 flex ${right ? "" : "justify-end"}`}><Form results={form[t.id]} small /></span>}
      </span>
    </span>
  );
  return (
    <article className="relative grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 border-t border-white/[0.06] px-3 py-3 transition-colors hover:bg-raised sm:px-4 xl:grid-cols-[36px_58px_minmax(290px,1.7fr)_minmax(130px,1fr)_142px_284px_90px]">
      <Star id={m.id} name={name} />
      <div className="text-sm max-xl:flex max-xl:items-center max-xl:gap-2 xl:text-center">
        {live ? <span className="inline-block rounded-full border border-away/50 bg-away/10 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-away">• EN VIVO</span>
          : played ? <span className="text-[13px] text-soft">Final</span>
          : <span className="font-medium">{STATUS[m.status] ?? (m.kickoff_precision === "time" ? timeOf(m.kickoff_at, zone) : "Por fijar")}</span>}
        {dated && <span className="block text-xs whitespace-nowrap text-soft">{dayName(dayKey(m.kickoff_at, zone), { day: "numeric", month: "short" })}</span>}
      </div>
      <Link href={`/partidos/${m.id}`} aria-label={name}
        className="col-span-3 row-start-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 after:absolute after:inset-0 xl:col-span-1 xl:row-start-auto">
        {team(m.home)}
        {m.home_goals !== null && m.away_goals !== null
          ? <span className="figures text-lg whitespace-nowrap">{m.home_goals} - {m.away_goals}</span>
          : <span className="text-[13px] text-dim">vs</span>}
        {team(m.away, true)}
      </Link>
      <div className="col-span-3 min-w-0 xl:col-span-1">{f && <Values match={m} view={view} />}</div>
      <div className="text-[13px] max-xl:col-span-3 max-xl:flex max-xl:items-center max-xl:gap-3">
        {odds && (
          <>
            <span className="flex items-center justify-between gap-2 text-[11px] whitespace-nowrap text-soft">
              <span>{note(["odds"]) ? "Cuotas simuladas" : "Cuotas"}</span>
              {value && <span className="rounded bg-away/15 px-1.5 font-semibold text-away" title={`${SIDE[value.side]}: ${signed(value.ev * 100, 1)}%`}>+EV</span>}
            </span>
            <span className="font-medium whitespace-nowrap">{odds.map((o) => decimal(o.price, 2)).join(" • ")}</span>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 max-xl:col-span-3">
        {f && (
          <>
            <span className={chip} title="Goles esperados por nuestro modelo">xG: {decimal(f.lambda_home)} - {decimal(f.lambda_away)}</span>
            <span className={chip}>Over 2.5: {percent(f.p_over25)}</span>
            <span className={chip}>BTTS: {percent(f.p_btts)}</span>
          </>
        )}
      </div>
      <span aria-hidden className={`rounded-lg border px-2.5 py-1.5 text-center text-[13px] font-medium whitespace-nowrap max-xl:col-start-3 max-xl:row-start-1 ${live ? "border-away/50 text-away" : "border-line bg-raised"}`}>
        {live ? "En vivo →" : "Análisis →"}
      </span>
    </article>
  );
}

/** La barra y sus cifras cambian con la pestana elegida. */
function Values({ match: m, view }: { match: Match; view: View }) {
  const f = m.forecast!;
  const result: [number, string][] = [[f.p_home, "bg-home"], [f.p_draw, "bg-draw"], [f.p_away, "bg-away"]];
  const labels = (items: [string, string, string?][]) => (
    <span className="mt-1.5 flex justify-between gap-2 text-[13px]">
      {items.map(([label, text, tone]) => <span key={label} className="whitespace-nowrap"><span className={view === "percent" || view === "fair" ? "sr-only" : "text-soft"}>{label} </span><span className={`font-semibold ${tone ?? ""}`}>{text}</span></span>)}
    </span>
  );
  if (view === "totals" || view === "btts") {
    const p = view === "totals" ? f.p_over25 : f.p_btts;
    const [yes, no] = view === "totals" ? ["Over 2.5", "Under 2.5"] : ["Sí", "No"];
    return <><ResultBar parts={[[p, "bg-home"], [1 - p, "bg-draw"]]} />{labels([[yes, percent(p)], [no, percent(1 - p)]])}</>;
  }
  if (view === "value") {
    const odds = m.status === "finished" ? null : simulatedOdds(m);
    if (!odds) return <span className="text-[13px] text-soft">Sin cuotas</span>;
    return <><ResultBar parts={result} />{labels(odds.map((o) => [{ home: "1", draw: "X", away: "2" }[o.side], `${signed(o.ev * 100, 1)}%`, o.ev > 0 ? "text-mint" : "text-soft"]))}</>;
  }
  const show = view === "fair" ? fairOdds : percent;
  return <><ResultBar parts={result} />{labels([[m.home.name, show(f.p_home)], ["Empate", show(f.p_draw)], [m.away.name, show(f.p_away)]])}</>;
}
