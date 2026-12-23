"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { shortName } from "@/lib/kits";
import type { Team } from "@/lib/types";
import { useFavourites } from "@/lib/favourites";
import { Kickoff } from "./clock";
import { BellIcon, SearchIcon } from "./icons";
import { Kit } from "./kit";

export type Entry = { href: string; label: string; teams: Team[]; match?: { id: number; at: string; precise: boolean } };

const TABS = [
  ["/", "Inicio"], ["/partidos", "Partidos"], ["/estadisticas", "Estadísticas"], ["/jugadores", "Jugadores"],
  ["/fantasy", "Fantasy"], ["/historial", "Historial"],
];

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Header({ entries }: { entries: Entry[] }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-x-3 px-4 sm:px-6">
        <Link href="/" className="mr-3 flex h-14 items-center gap-2.5 text-[17px] font-bold tracking-tight whitespace-nowrap">
          <svg viewBox="0 0 28 20" width="26" height="19" aria-hidden>
            <path d="M5 0H15L10 20H0Z" fill="var(--color-home)" /><path d="M18 0H28L23 20H13Z" fill="var(--color-away)" />
          </svg>
          <span className="max-sm:sr-only">Proyecto FP</span>
        </Link>
        <nav aria-label="Principal" className="order-3 -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto px-2 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
          {TABS.map(([href, label]) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center border-b-2 px-2 text-sm font-medium whitespace-nowrap transition-colors sm:px-3.5 lg:h-14 ${
                  active ? "border-home text-text" : "border-transparent text-soft hover:text-text"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
        <Search entries={entries} />
        <Bell entries={entries} />
        <Link href="/prueba" className="inline-flex h-8 items-center rounded-full border border-away/45 bg-away/10 px-3 text-[13px] font-medium whitespace-nowrap transition-colors hover:bg-away/20">
          <span className="max-md:hidden">7 días de prueba gratis</span><span className="md:hidden">Prueba gratis</span>
        </Link>
      </div>
    </header>
  );
}

/** Partidos marcados con estrella que todavia no se han jugado. */
function Bell({ entries }: { entries: Entry[] }) {
  const { ids } = useFavourites("matches");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const followed = entries.filter((e) => e.match && ids.has(e.match.id));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onDown); window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Partidos que sigues: ${followed.length}`}
        className="relative grid size-9 place-items-center rounded-lg text-soft transition-colors hover:bg-raised hover:text-text">
        <BellIcon size={20} />
        {followed.length > 0 && <span className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-home px-1 text-[10px] font-bold text-ink">{followed.length}</span>}
      </button>
      {open && (
        <div className="absolute top-11 right-0 w-72 overflow-hidden rounded-xl border border-active bg-raised shadow-glow max-sm:-right-28">
          <p className="border-b border-white/[0.06] px-4 py-2.5 text-sm font-semibold">Partidos que sigues</p>
          {followed.length ? (
            <ul className="max-h-80 overflow-y-auto">{followed.map((e) => (
              <li key={e.href}><Link href={e.href} onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm transition-colors hover:bg-white/5">
                <span className="block truncate">{e.teams.map((t) => shortName(t.name)).join(" - ")}</span>
                <span className="text-[13px] text-soft"><Kickoff iso={e.match!.at} precise={e.match!.precise} /></span>
              </Link></li>
            ))}</ul>
          ) : <p className="px-4 py-4 text-sm text-soft">Marca la estrella de un partido para verlo aquí.</p>}
        </div>
      )}
    </div>
  );
}

function Search({ entries }: { entries: Entry[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const words = plain(text).split(/\s+/).filter(Boolean);
  const found = words.length ? entries.filter((e) => words.every((w) => plain(e.label).includes(w))).slice(0, 7) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (entry?: Entry) => {
    if (!entry) return;
    setText("");
    setOpen(false);
    input.current?.blur();
    router.push(entry.href);
  };
  const visible = open && words.length > 0;
  return (
    <div className="relative ml-auto w-28 min-[400px]:w-36 sm:w-56">
      <SearchIcon size={16} className="pointer-events-none absolute top-2.5 left-2.5 text-soft" />
      <input ref={input} type="search" value={text} placeholder="Buscar" aria-label="Buscar equipo o partido"
        role="combobox" aria-expanded={visible} aria-controls="resultados" aria-activedescendant={visible && found[index] ? `r-${index}` : undefined}
        className="h-9 w-full rounded-lg border border-line bg-panel pr-2 pl-8.5 text-sm transition-colors placeholder:text-soft hover:border-active"
        onChange={(e) => { setText(e.target.value); setIndex(0); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setIndex((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + found.length) % Math.max(1, found.length));
          } else if (e.key === "Enter") go(found[index]);
          else if (e.key === "Escape") setOpen(false);
        }} />
      {visible && (
        <ul id="resultados" role="listbox" className="absolute right-0 mt-1.5 w-72 overflow-hidden rounded-xl border border-active bg-panel shadow-glow max-sm:-right-24">
          {found.map((e, i) => (
            <li key={e.href} id={`r-${i}`} role="option" aria-selected={i === index} onPointerDown={(ev) => { ev.preventDefault(); go(e); }}
              onPointerMove={() => setIndex(i)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm ${i === index ? "bg-raised" : ""}`}>
              {e.teams.map((t) => <Kit key={t.id} team={t.name} size={18} />)}
              <span className="truncate">{e.teams.map((t) => shortName(t.name)).join(" - ")}</span>
            </li>
          ))}
          {!found.length && <li className="px-3 py-2.5 text-sm text-soft">Sin resultados para “{text}”</li>}
        </ul>
      )}
    </div>
  );
}
