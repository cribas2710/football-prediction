"use client";
import { useEffect, useRef, useState } from "react";
import type { League } from "@/lib/leagues";
import { ChevronDown } from "./icons";
import { LeagueLogo } from "./league-logo";

/** Desplegable con el logo de cada liga. `null` es "todas". */
export function LeagueSelect({ leagues, value, onChange, all = false }: { leagues: League[]; value: string | null; onChange: (slug: string | null) => void; all?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onDown); window.removeEventListener("keydown", onKey); };
  }, [open]);
  const current = leagues.find((l) => l.slug === value);
  const options: (League | null)[] = [...(all ? [null] : []), ...leagues];
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label="Competición" onClick={() => setOpen(!open)}
        className="flex h-10 items-center gap-2.5 rounded-xl border border-line bg-panel px-3 text-sm font-medium transition-colors hover:border-active">
        {current && <LeagueLogo slug={current.slug} size={22} />}{current?.name ?? "Todas las competiciones"}<ChevronDown size={15} className="text-soft" />
      </button>
      {open && (
        <ul role="listbox" className="absolute right-0 z-20 mt-1.5 w-64 overflow-hidden rounded-xl border border-active bg-raised py-1 shadow-glow max-sm:right-auto max-sm:left-0">
          {options.map((l) => (
            <li key={l?.slug ?? "all"} role="option" aria-selected={(l?.slug ?? null) === value}>
              <button type="button" onClick={() => { onChange(l?.slug ?? null); setOpen(false); }}
                className={`flex h-10 w-full items-center gap-2.5 px-3 text-left text-sm transition-colors hover:bg-white/5 ${(l?.slug ?? null) === value ? "font-semibold" : "text-soft"}`}>
                {l ? <LeagueLogo slug={l.slug} size={20} /> : <span className="w-5" />}{l?.name ?? "Todas las competiciones"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
