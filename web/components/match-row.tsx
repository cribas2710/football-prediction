"use client";
import Link from "next/link";
import { dayKey, dayName, fairOdds, percent, timeOf } from "@/lib/format";
import { shortName } from "@/lib/kits";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { Kit } from "./kit";
import { Territory } from "./pitch";

const STATUS: Partial<Record<Match["status"], string>> = {
  finished: "Final", live: "En juego", postponed: "Aplazado", suspended: "Suspendido", cancelled: "Cancelado",
};

export function MatchRow({ match, odds = false, compact = false, dated = false }: {
  match: Match; odds?: boolean; compact?: boolean; dated?: boolean;
}) {
  const zone = useZone();
  const f = match.forecast;
  const show = odds ? fairOdds : percent;
  const played = match.status === "finished";
  const side = (team: Match["home"], goals: number | null, won: boolean) => (
    <span className={`flex items-center gap-2.5 ${played && !won ? "text-soft" : ""}`}>
      <Kit team={team.name} size={20} />
      <span className="truncate font-medium">{shortName(team.name)}</span>
      {played && <span className="figures ml-auto text-lg leading-none">{goals}</span>}
    </span>
  );
  return (
    <Link href={`/partidos/${match.id}`}
      className={`grid items-center gap-x-4 gap-y-3 border-b border-line px-4 py-3 transition-colors last:border-0 hover:bg-raised sm:px-5 ${
        compact ? "grid-cols-[52px_1fr]" : "grid-cols-[52px_1fr] sm:grid-cols-[64px_1fr_240px]"}`}>
      <span className="text-sm leading-tight text-soft">{dated ? dayName(dayKey(match.kickoff_at, zone), { day: "numeric", month: "short" }) : STATUS[match.status] ?? (match.kickoff_precision === "time" ? timeOf(match.kickoff_at, zone) : "Por fijar")}</span>
      <span className="grid min-w-0 gap-1.5">
        {side(match.home, match.home_goals, match.home_goals! >= match.away_goals!)}
        {side(match.away, match.away_goals, match.away_goals! >= match.home_goals!)}
      </span>
      {f && (
        <span className={`grid gap-2 ${compact ? "col-span-2" : "col-span-2 sm:col-span-1"}`}>
          <Territory forecast={f} />
          <span className="flex justify-between text-sm">
            <span><span className="sr-only">{match.home.name} </span>{show(f.p_home)}</span>
            <span className="text-soft"><span className="sr-only">Empate </span>{show(f.p_draw)}</span>
            <span><span className="sr-only">{match.away.name} </span>{show(f.p_away)}</span>
          </span>
        </span>
      )}
    </Link>
  );
}
