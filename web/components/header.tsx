"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { shortName } from "@/lib/kits";
import type { Team } from "@/lib/types";
import { Kit } from "./kit";

export type Entry = { href: string; label: string; teams: Team[]; at?: string };

const TABS = [
  ["/partidos", "Partidos"], ["/estadisticas", "Estadísticas"], ["/jugadores", "Jugadores"],
  ["/fantasy", "Fantasy"], ["/historial", "Historial"],
];

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Header({ entries }: { entries: Entry[] }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ink">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-8 px-4 sm:px-6">
        <Link href="/" className="flex h-14 items-center gap-2.5 text-lg font-extrabold tracking-tight [font-stretch:120%]">
          <svg viewBox="0 0 28 20" width="28" height="20" aria-hidden>
            <path d="M5 0H15L10 20H0Z" fill="var(--color-home)" /><path d="M18 0H28L23 20H13Z" fill="var(--color-away)" />
          </svg>
          Proyecto FP
        </Link>
        <nav aria-label="Principal" className="order-3 -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto px-2 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
          {TABS.map(([href, label]) => {
            const active = path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center border-b-2 px-2 text-sm sm:px-3.5 sm:text-[15px] font-medium whitespace-nowrap transition-colors lg:h-14 ${
                  active ? "border-home text-text" : "border-transparent text-soft hover:text-text"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
        <Search entries={entries} />
      </div>
    </header>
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
    <div className="relative ml-auto w-40 sm:w-64">
      <input ref={input} type="search" value={text} placeholder="Buscar" aria-label="Buscar equipo o partido"
        role="combobox" aria-expanded={visible} aria-controls="resultados" aria-activedescendant={visible && found[index] ? `r-${index}` : undefined}
        className="h-9 w-full bg-raised px-3 text-sm placeholder:text-soft"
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
        <ul id="resultados" role="listbox" className="absolute right-0 mt-1.5 w-72 border border-line bg-panel sm:w-full">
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
