"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { dayKey, dayName, decimal, fairOdds, percent, timeOf } from "@/lib/format";
import { shortName } from "@/lib/kits";
import type { Result } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { Kit } from "./kit";
import { Star } from "./star";
import { Form } from "./ui";

export type View = "percent" | "fair" | "totals" | "btts";

const STATUS: Partial<Record<Match["status"], string>> = { postponed: "Aplazado", suspended: "Suspendido", cancelled: "Cancelado" };
const chip = "rounded-lg border border-line bg-white/[0.02] px-1.5 py-1 text-xs whitespace-nowrap";

export function MatchLine({ match: m, view = "percent", form, dated = false }: {
  match: Match; view?: View; form?: Record<number, Result[]>; dated?: boolean;
}) {
  const zone = useZone();
  const f = m.forecast;
  const [live, played] = [m.status === "live", m.status === "finished"];
  const name = `${m.home.name} - ${m.away.name}`;
  const team = (t: Match["home"], right = false) => (
    <span className={`flex min-w-0 items-center gap-2.5 ${right ? "" : "flex-row-reverse text-right"}`}>
      <Kit team={t.name} size={28} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{shortName(t.name)}</span>
        {!played && form?.[t.id] && <span className={`mt-1 flex ${right ? "" : "justify-end"}`}><Form results={form[t.id]} small /></span>}
      </span>
    </span>
  );
  return (
    <article className="card relative grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-3 py-2.5 transition-colors hover:border-active hover:bg-raised sm:px-4 xl:min-h-[60px] xl:grid-cols-[36px_60px_minmax(344px,1.1fr)_minmax(170px,1fr)_282px_90px] min-[87.5rem]:grid-cols-[36px_66px_minmax(318px,1.1fr)_minmax(180px,1fr)_282px_90px] xl:py-1.5">
      <Star id={m.id} name={name} />
      <div className="text-sm max-xl:flex max-xl:items-center max-xl:gap-2 xl:text-center">
        {live ? <span className="inline-block rounded-full border border-away/50 bg-away/10 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-away">• EN VIVO</span>
          : played ? <span className="text-[13px] text-soft">Final</span>
          : <span className="font-semibold">{STATUS[m.status] ?? (m.kickoff_precision === "time" ? timeOf(m.kickoff_at, zone) : "Por fijar")}</span>}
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

/** Cifras a los lados de la barra y la del empate dentro. Cambian con la pestana elegida. */
function Values({ match: m, view }: { match: Match; view: View }) {
  const f = m.forecast!;
  const row = (left: ReactNode, parts: Part[], right: ReactNode) => (
    <span className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 text-sm font-semibold whitespace-nowrap">{left}<Bar parts={parts} />{right}</span>
  );
  const end = (label: string, text: string, tone = "", seen = false) => <span className={`min-w-9 ${tone}`}><span className={seen ? "block text-[11px] font-normal text-soft" : "sr-only"}>{label} </span>{text}</span>;
  if (view === "totals" || view === "btts") {
    const p = view === "totals" ? f.p_over25 : f.p_btts;
    const [yes, no] = view === "totals" ? ["Over 2.5", "Under 2.5"] : ["Sí", "No"];
    return row(end(yes, percent(p), "text-right", true), [[p, "bg-home"], [1 - p, "bg-away"]], end(no, percent(1 - p), "", true));
  }
  const parts = (middle: string): Part[] => [[f.p_home, "bg-home"], [f.p_draw, "bg-[#2a3756]", middle], [f.p_away, "bg-away"]];
  const show = view === "fair" ? fairOdds : percent;
  return row(end(m.home.name, show(f.p_home), "text-right"), parts(show(f.p_draw)), end(m.away.name, show(f.p_away)));
}

type Part = [share: number, color: string, text?: string];

function Bar({ parts }: { parts: Part[] }) {
  return (
    <span className="flex h-3.5 gap-px overflow-hidden rounded-full">
      {parts.map(([share, color, text], i) => (
        <span key={i} className={`grid min-w-0 place-items-center text-[11px] leading-none font-medium text-text/90 ${color}`} style={{ flexGrow: Math.max(share, 0.01), flexBasis: 0, minWidth: text ? 34 : undefined }}>
          {text && <><span className="sr-only">Empate </span>{text}</>}
        </span>
      ))}
    </span>
  );
}
