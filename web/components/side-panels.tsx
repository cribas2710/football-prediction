"use client";
import Link from "next/link";
import type { TeamStats } from "@/lib/advanced";
import { calendar } from "@/lib/calendar";
import { percent } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { clearest, runs } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { Kit } from "./kit";
import { useToday } from "./today";
import { Panel, TeamLink } from "./ui";

const empty = "px-4 py-6 text-center text-sm text-soft";

/** Los favoritos con mas probabilidad de la proxima jornada, segun nuestro modelo. */
export function Favourites({ matches, renderedAt }: { matches: Match[]; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  // Solo partidos por jugar: si la jornada acaba hoy, pasa a la siguiente.
  const { nextRound, byRound } = calendar(matches.filter((m) => m.status === "scheduled" && m.forecast), today, zone);
  const list = clearest(byRound.get(nextRound) ?? []);
  return (
    <Panel title="Favoritos más claros" note={list.length ? `Ganar en la jornada ${nextRound}` : undefined}>
      {list.length ? (
        <ol className="px-2 py-2">
          {list.map(({ match, side, p }) => {
            const [team, rival] = side === "home" ? [match.home, match.away] : [match.away, match.home];
            return (
              <li key={match.id}>
                <Link href={`/partidos/${match.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-raised">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Kit team={team.name} size={22} />
                    <span className="min-w-0"><span className="block truncate font-medium">{shortName(team.name)}</span>
                      <span className="block truncate text-xs text-soft">vs {shortName(rival.name)}</span></span>
                  </span>
                  <span className="text-right"><span className={`figures block ${side === "home" ? "text-home" : "text-away"}`}>{percent(p)}</span><span className="block text-xs text-soft">{side === "home" ? "En casa" : "Fuera"}</span></span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : <p className={empty}>Aún no hay probabilidades para la próxima jornada.</p>}
    </Panel>
  );
}

const TOP = 3;

export function Runs({ rows }: { rows: TeamStats[] }) {
  const { winning, unbeaten, winless } = runs(rows);
  const groups = ([["Ganando", winning, "text-mint"], ["Sin perder", unbeaten, "text-home"], ["Sin ganar", winless, "text-rose"]] as const).filter(([, list]) => list.length);
  return (
    <Panel title="Rachas en curso" note="Partidos seguidos">
      {groups.map(([name, list, tone]) => (
        <div key={name} className="border-b border-white/[0.06] px-4 py-2.5 last:border-0">
          <h3 className="mb-1 text-[13px] font-medium text-soft">{name}</h3>
          <ol>
            {list.slice(0, TOP).map(({ row, length }) => (
              <li key={row.team.id} className="flex items-center justify-between gap-3 py-1 text-sm"><TeamLink team={row.team} size={18} /><span className={`figures ${tone}`}>{length}</span></li>
            ))}
          </ol>
        </div>
      ))}
      {!groups.length && <p className={empty}>Ningún equipo lleva dos partidos seguidos igual.</p>}
    </Panel>
  );
}
