"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { timeOf } from "@/lib/format";
import { shortName } from "@/lib/kits";
import type { Match } from "@/lib/types";
import { useZone } from "./clock";
import { Kit } from "./kit";
import { Star } from "./star";

const SECTIONS = [["resumen", "Resumen"], ["probabilidades", "Probabilidades"], ["goles", "Goles y Tendencias"], ["jugadores", "Jugadores"], ["estilos", "Estilos de juego"]] as const;

/** Barra fija del partido. En la ficha salta entre bloques; en las demas paginas vuelve a ellos. */
export function MatchTabs({ match, page = "match", score, badge }: { match: Match; page?: "match" | "compare" | "simulator"; score?: string; badge?: ReactNode }) {
  const zone = useZone();
  const [visible, setVisible] = useState<string>("resumen");
  useEffect(() => {
    if (page !== "match") return;
    const update = () => {
      const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const present = SECTIONS.filter(([id]) => document.getElementById(id));
      const current = bottom ? present.at(-1) : present.findLast(([id]) => document.getElementById(id)!.getBoundingClientRect().top < 180);
      setVisible(current?.[0] ?? "resumen");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [page]);
  // En pantallas pequenas la pestana activa se desplaza a la vista.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const on = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (on) nav.current!.scrollLeft = on.offsetLeft - nav.current!.offsetLeft - 60;
  }, [visible, page]);
  const middle = score ?? (match.status === "finished" ? `${match.home_goals} - ${match.away_goals}` : match.kickoff_precision === "time" ? timeOf(match.kickoff_at, zone) : "vs");
  const tab = (on: boolean) => `flex h-8.5 shrink-0 items-center rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${on ? "bg-[#1c2a4d] text-text ring-1 ring-active ring-inset" : "text-soft hover:text-text"}`;
  return (
    <div className="sticky top-[97px] z-20 -mx-4 -mt-5 mb-4 border-b border-line bg-panel/90 backdrop-blur-md sm:-mx-6 lg:top-[57px]">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-2 sm:px-6">
        <div className="hidden items-center gap-2.5 text-sm font-semibold whitespace-nowrap xl:flex">
          <Kit team={match.home.name} size={24} />{shortName(match.home.name)}<span className="px-1 text-soft">{middle}</span>{shortName(match.away.name)}<Kit team={match.away.name} size={24} />
        </div>
        <nav ref={nav} aria-label="Partido" className="flex min-w-0 flex-1 gap-1 overflow-x-auto xl:justify-center">
          {SECTIONS.map(([id, name]) => page === "match"
            ? <a key={id} href={`#${id}`} aria-current={visible === id ? "true" : undefined} className={tab(visible === id)}>{name}</a>
            : <Link key={id} href={`/partidos/${match.id}#${id}`} className={tab(false)}>{name}</Link>)}
          <Link href={`/partidos/${match.id}/comparar`} aria-current={page === "compare" ? "page" : undefined} className={tab(page === "compare")}>Comparar</Link>
          <Link href={`/partidos/${match.id}/simulador`} aria-current={page === "simulator" ? "page" : undefined} className={tab(page === "simulator")}>Simulador IA</Link>
        </nav>
        {badge && <div className="hidden min-[1480px]:block">{badge}</div>}
        <Star id={match.id} name={`${match.home.name} - ${match.away.name}`} />
      </div>
    </div>
  );
}
