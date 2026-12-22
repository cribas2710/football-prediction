import Link from "next/link";
import type { ReactNode } from "react";
import { anySimulated, type Metric } from "@/lib/data-source";
import { shortName } from "@/lib/kits";
import type { Result } from "@/lib/stats";
import { WarnIcon } from "./icons";
import { Kit } from "./kit";

export function Panel({ title, note, action, children, className = "", id }: {
  title?: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string;
}) {
  return (
    <section id={id} className={`card min-w-0 scroll-mt-32 overflow-hidden ${className}`}>
      {title && (
        <header className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-white/[0.06] px-4 py-2.5 sm:px-5">
          <div className="min-w-0"><h2 className="text-[15px]">{title}</h2>{note && <p className="mt-0.5 text-[13px] text-soft">{note}</p>}</div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/** Aviso ambar: solo aparece si alguna de las metricas es simulada. */
export function SimulatedBanner({ metrics, children }: { metrics: Metric[]; children: ReactNode }) {
  if (!anySimulated(metrics)) return null;
  return (
    <p className="inline-flex items-center gap-2 rounded-lg border border-amber/40 bg-amber/10 px-3 py-1.5 text-[13px] text-amber">
      <WarnIcon size={16} />{children}
    </p>
  );
}

const RESULT: Record<Result, { letter: string; name: string; className: string }> = {
  W: { letter: "G", name: "Ganado", className: "bg-mint/18 text-mint" },
  D: { letter: "E", name: "Empatado", className: "bg-white/8 text-soft" },
  L: { letter: "P", name: "Perdido", className: "bg-rose/18 text-rose" },
};

export function Form({ results, small = false }: { results: Result[]; small?: boolean }) {
  return (
    <span className="flex gap-1">
      {results.slice(-5).map((r, i) => (
        <span key={i} title={RESULT[r].name} className={`grid place-items-center rounded font-semibold ${small ? "size-4 text-[10px]" : "size-5.5 text-[11px]"} ${RESULT[r].className}`}>
          {RESULT[r].letter}
        </span>
      ))}
    </span>
  );
}

export function TeamLink({ team, size = 22 }: { team: { id: number; name: string }; size?: number }) {
  return (
    <Link href={`/equipos/${team.id}`} className="flex min-w-0 items-center gap-2.5 transition-colors hover:text-home">
      <Kit team={team.name} size={size} />
      <span className="truncate">{shortName(team.name)}</span>
    </Link>
  );
}

export const buttonClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-action px-6 font-semibold text-white shadow-press transition-colors duration-150 hover:bg-[#3a74f2] disabled:opacity-60";
export const quietButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-raised px-3.5 text-sm font-medium transition-colors duration-150 hover:border-active";

export function Segmented<T extends string>({ value, onChange, options, label, className = "" }: {
  value: T; onChange: (v: T) => void; options: readonly (readonly [T, ReactNode])[]; label: string; className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`flex max-w-full overflow-x-auto rounded-xl border border-line bg-ink/60 p-1 text-[13px] ${className}`}>
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={`flex h-7.5 shrink-0 items-center gap-1.5 rounded-lg px-3 font-medium whitespace-nowrap transition-colors duration-150 ${
            value === id ? "bg-[#1c2a4d] text-text ring-1 ring-active" : "text-soft hover:text-text"}`}>
          {name}
        </button>
      ))}
    </div>
  );
}

export const Trial = () => (
  <span title="La mejora sobre la media de la liga todavía no está demostrada" className="rounded bg-raised px-1.5 py-0.5 text-[11px] text-soft">
    En prueba
  </span>
);

/** Barra 1X2: azul local, gris empate, coral visitante. */
export function ResultBar({ parts, className = "h-2" }: { parts: [share: number, color: string][]; className?: string }) {
  return (
    <span className={`flex gap-[3px] ${className}`} aria-hidden>
      {parts.map(([share, color], i) => <span key={i} className={`rounded-full ${color}`} style={{ flexGrow: Math.max(share, 0.01), flexBasis: 0 }} />)}
    </span>
  );
}
