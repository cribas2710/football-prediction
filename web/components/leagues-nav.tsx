"use client";
import Link from "next/link";
import { useState } from "react";
import { LEAGUE_GROUPS } from "@/lib/leagues";
import { ChevronDown } from "./icons";
import { LeagueLogo } from "./league-logo";

/** `#...` lleva a un bloque de la portada; el resto, a su pagina. */
const SHORTCUTS = [["Clasificación", "#clasificacion"], ["Partidos", "/partidos"], ["Jugadores", "/jugadores"], ["Estadísticas", "/estadisticas"]];

export function LeaguesNav({ active, onChange }: { active: string; onChange: (slug: string) => void }) {
  const [open, setOpen] = useState<string>();
  return (
    <nav aria-label="Ligas" className="card p-2">
      {LEAGUE_GROUPS.map((group, i) => (
        <details key={group.name} open className={`group/g ${i ? "mt-2 border-t border-white/[0.06] pt-2" : ""}`}>
          <summary className="flex h-9 items-center justify-between rounded-lg px-2 text-[13px] font-semibold transition-colors hover:bg-raised">
            {group.name}<ChevronDown size={15} className="text-soft transition-transform group-open/g:rotate-180" />
          </summary>
          <ul className="grid gap-0.5 pt-1">
            {group.leagues.map((l) => {
              const on = l.slug === active;
              const expanded = open === l.slug;
              return (
                <li key={l.slug}>
                  <div className={`flex items-center rounded-lg border transition-colors ${on ? "border-active bg-gradient-to-r from-home/20 to-transparent shadow-glow" : "border-transparent hover:bg-raised"}`}>
                    <button type="button" aria-pressed={on} onClick={() => onChange(l.slug)} className={`flex h-9 min-w-0 flex-1 items-center gap-2.5 pl-2 text-left text-[13px] ${on ? "font-semibold" : "text-soft hover:text-text"}`}>
                      <LeagueLogo slug={l.slug} size={20} /><span className="truncate">{l.name}</span>
                    </button>
                    <button type="button" aria-expanded={expanded} aria-label={`Accesos de ${l.name}`} onClick={() => setOpen(expanded ? undefined : l.slug)}
                      className="grid size-9 place-items-center text-dim hover:text-text"><ChevronDown size={14} className={`transition-transform ${expanded ? "rotate-180" : ""}`} /></button>
                  </div>
                  {expanded && (l.code ? (
                    <ul className="my-1 ml-5 border-l border-line pl-3">
                      {SHORTCUTS.map(([name, href]) => <li key={name}><Link href={href} onClick={() => onChange(l.slug)} className="block py-1.5 text-[13px] text-soft transition-colors hover:text-text">{name}</Link></li>)}
                    </ul>
                  ) : <p className="my-1 ml-5 border-l border-line py-1.5 pl-3 text-[13px] text-dim">Todavía sin datos</p>)}
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </nav>
  );
}
