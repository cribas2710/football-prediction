"use client";
import Link from "next/link";
import { dayKey, dayName, shiftDay, timeOf } from "@/lib/format";
import { shortName } from "@/lib/kits";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { Kit } from "./kit";
import { Star } from "./star";
import { useToday } from "./today";
import { Panel, ResultBar } from "./ui";

export function Upcoming({ matches, renderedAt }: { matches: Match[]; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  const list = matches.filter((m) => m.status === "live" || (m.status !== "cancelled" && dayKey(m.kickoff_at, zone) >= today)).slice(0, 10);
  const when = (m: Match) => {
    const day = dayKey(m.kickoff_at, zone);
    const name = day === today ? "Hoy" : day === shiftDay(today, 1) ? "Mañana" : dayName(day, { weekday: "short", day: "numeric" });
    return m.status === "live" ? "En vivo" : `${name}${m.kickoff_precision === "time" ? ` ${timeOf(m.kickoff_at, zone)}` : ""}`;
  };
  return (
    <Panel title="Partidos de hoy & Próximos">
      <ul className="grid gap-2 p-3">
        {list.map((m) => (
          <li key={m.id} className="relative flex items-center gap-1 rounded-xl border border-line bg-raised/40 py-2 pr-1 pl-3 transition-colors hover:border-active hover:bg-raised">
            <div className="min-w-0 flex-1">
              <p className="mb-1 flex items-center gap-2 text-[11px] text-soft">
                <span className={`rounded px-1.5 py-0.5 font-medium ${m.status === "live" ? "bg-away/15 text-away" : "bg-white/6 text-text"}`}>{when(m)}</span>
                <span className="truncate">{m.season.competition.name}</span>
              </p>
              <Link href={`/partidos/${m.id}`} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 text-[13px] font-medium after:absolute after:inset-0">
                <span className="flex min-w-0 items-center gap-1.5"><Kit team={m.home.name} size={18} /><span className="truncate">{shortName(m.home.name)}</span></span>
                <span className="text-[11px] font-normal text-dim">vs</span>
                <span className="flex min-w-0 items-center justify-end gap-1.5"><span className="truncate">{shortName(m.away.name)}</span><Kit team={m.away.name} size={18} /></span>
              </Link>
              {m.forecast && <ResultBar className="mt-1.5 h-1" parts={[[m.forecast.p_home, "bg-home"], [m.forecast.p_draw, "bg-draw"], [m.forecast.p_away, "bg-away"]]} />}
            </div>
            <Star id={m.id} name={`${m.home.name} - ${m.away.name}`} />
          </li>
        ))}
        {!list.length && <li className="px-2 py-6 text-center text-sm text-soft">No quedan partidos por jugar.</li>}
      </ul>
      <Link href="/partidos" className="flex h-11 items-center justify-center border-t border-white/[0.06] text-[13px] font-medium text-soft transition-colors hover:bg-raised hover:text-text">Ver todos los partidos →</Link>
    </Panel>
  );
}
