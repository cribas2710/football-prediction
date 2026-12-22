"use client";
import Link from "next/link";
import { dayKey, dayName } from "@/lib/format";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { MatchRow } from "./match-row";
import { Panel } from "./ui";
import { useToday } from "./today";

/** Los partidos de hoy o, si no hay, los del siguiente dia con partidos. */
export function NextMatches({ matches, renderedAt }: { matches: Match[]; renderedAt: string }) {
  const zone = useZone();
  const today = useToday(zone, renderedAt);
  const day = matches.map((m) => dayKey(m.kickoff_at, zone)).find((d) => d >= today);
  if (!day) return null;
  const list = matches.filter((m) => dayKey(m.kickoff_at, zone) === day);
  const title = day === today ? "Hoy" : dayName(day, { weekday: "long", day: "numeric", month: "short" });
  return (
    <Panel title={title[0].toUpperCase() + title.slice(1)} action={<Link href="/partidos" className="text-sm whitespace-nowrap text-soft hover:text-text">Ver todos</Link>}>
      {list.map((m) => <MatchRow key={m.id} match={m} compact />)}
    </Panel>
  );
}
