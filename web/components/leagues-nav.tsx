"use client";
import { LEAGUE_GROUPS } from "@/lib/leagues";
import { ChevronDown } from "./icons";
import { LeagueLogo } from "./league-logo";

/** Solo ligas. Las que aun no tienen datos se ven apagadas. */
export function LeaguesNav({ active, onChange }: { active: string; onChange: (slug: string) => void }) {
  return (
    <nav aria-label="Ligas" className="card p-2">
      {LEAGUE_GROUPS.map((group, i) => (
        <details key={group.name} open className={`group/g ${i ? "mt-2 border-t border-white/[0.06] pt-2" : ""}`}>
          <summary className="flex h-10 items-center justify-between rounded-lg px-2 text-sm font-semibold transition-colors hover:bg-raised">
            {group.name}<ChevronDown size={16} className="text-soft transition-transform group-open/g:rotate-180" />
          </summary>
          <ul className="grid gap-0.5 pt-1">
            {group.leagues.map((l) => {
              const on = l.slug === active;
              return (
                <li key={l.slug}>
                  <button type="button" aria-pressed={on} title={l.code ? undefined : "Todavía sin datos"} onClick={() => onChange(l.slug)}
                    className={`flex h-10 w-full items-center gap-3 rounded-lg border px-2 text-left text-sm transition-colors ${on ? "border-active bg-gradient-to-r from-home/20 to-transparent font-semibold shadow-glow" : `border-transparent text-soft hover:bg-raised hover:text-text ${l.code ? "" : "opacity-65"}`}`}>
                    <LeagueLogo slug={l.slug} size={22} /><span className="truncate">{l.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </nav>
  );
}
