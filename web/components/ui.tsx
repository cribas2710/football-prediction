import Link from "next/link";
import type { ReactNode } from "react";
import type { Result } from "@/lib/stats";
import { shortName } from "@/lib/kits";
import { Kit } from "./kit";

export function Panel({ title, action, children, className = "" }: {
  title?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`min-w-0 bg-panel ${className}`}>
      {title && (
        <header className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-4 sm:px-5">
          <h2 className="text-[15px]">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

const RESULT: Record<Result, { letter: string; name: string; className: string }> = {
  W: { letter: "G", name: "Ganado", className: "bg-action text-white" },
  D: { letter: "E", name: "Empatado", className: "bg-raised text-soft" },
  L: { letter: "P", name: "Perdido", className: "text-soft ring-1 ring-inset ring-line" },
};

export function Form({ results }: { results: Result[] }) {
  return (
    <span className="flex gap-[3px]">
      {results.slice(-5).map((r, i) => (
        <span key={i} title={RESULT[r].name} className={`grid size-5 place-items-center text-[11px] font-semibold ${RESULT[r].className}`}>
          {RESULT[r].letter}
        </span>
      ))}
    </span>
  );
}

export function TeamLink({ team, size = 22 }: { team: { id: number; name: string }; size?: number }) {
  return (
    <Link href={`/equipos/${team.id}`} className="flex min-w-0 items-center gap-2.5 hover:text-home">
      <Kit team={team.name} size={size} />
      <span className="truncate">{shortName(team.name)}</span>
    </Link>
  );
}

export const buttonClass =
  "notch inline-flex h-11 items-center justify-center bg-action px-6 font-semibold text-white transition-colors hover:bg-[#1d4fd0]";
export const quietButtonClass =
  "notch inline-flex h-11 items-center justify-center bg-raised px-6 font-semibold transition-colors hover:bg-line";

export const Trial = () => (
  <span title="La mejora sobre la media de la liga todavía no está demostrada" className="bg-raised px-1.5 py-0.5 text-[11px] text-soft">
    En prueba
  </span>
);
