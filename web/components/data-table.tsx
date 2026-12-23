"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { nextSort, type Column, type Sort } from "@/lib/sorting";

export type TableColumn<T> = Column<T> & { cell: (row: T) => ReactNode; className?: string };
type Lead<T> = { label: string; cell: (row: T, index: number) => ReactNode; className?: string };

/** Tabla en la que se puede ordenar por cualquier columna numerica. */
export function DataTable<T>({ rows, columns, lead, tail, sort, onSort, rowKey, caption, defaultKey, minWidth }: {
  rows: T[]; columns: TableColumn<T>[]; lead: Lead<T>[]; tail?: Lead<T>[]; sort: Sort; onSort: (s: Sort) => void;
  rowKey: (row: T) => string | number; caption: string; defaultKey?: string; minWidth?: number;
}) {
  const before = columns.filter((c) => c.key === defaultKey);
  const rest = columns.filter((c) => c.key !== defaultKey);
  const head = (c: TableColumn<T>) => <Head key={c.key} column={c} sort={sort} onSort={onSort} />;
  const cell = (c: TableColumn<T>, r: T) => (
    <td key={c.key} className={`px-2 text-right transition-colors ${sort.key === c.key ? "bg-home/[0.07]" : ""} ${c.className ?? ""}`}>{c.cell(r)}</td>
  );
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <thead className="text-[13px] text-soft">
          <tr className="h-10 bg-white/[0.02]">
            {before.map(head)}
            {lead.map((l) => <th key={l.label} className={`px-2 text-left font-medium ${l.className ?? ""}`}>{l.label}</th>)}
            {rest.map(head)}
            {tail?.map((l) => <th key={l.label} className={`px-2 text-left font-medium ${l.className ?? ""}`}>{l.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey(r)} className="h-10 border-t border-white/[0.06] transition-colors hover:bg-raised/60">
              {before.map((c) => cell(c, r))}
              {lead.map((l) => <td key={l.label} className={`px-2 ${l.className ?? ""}`}>{l.cell(r, i)}</td>)}
              {rest.map((c) => cell(c, r))}
              {tail?.map((l) => <td key={l.label} className={`px-2 ${l.className ?? ""}`}>{l.cell(r, i)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Head<T>({ column, sort, onSort }: { column: TableColumn<T>; sort: Sort; onSort: (s: Sort) => void }) {
  const cell = useRef<HTMLTableCellElement>(null);
  const [open, setOpen] = useState<"" | "hover" | "tap">("");
  const active = sort.key === column.key;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen("");
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const onDown = (e: PointerEvent) => { if (!cell.current?.contains(e.target as Node)) close(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <th ref={cell} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`px-2 text-right font-medium whitespace-nowrap transition-colors ${active ? "bg-home/[0.07] text-text" : ""} ${column.className ?? ""}`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse" && column.help) setOpen("hover"); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(""); }}>
      <span className="inline-flex items-center gap-1">
        <button type="button" onClick={() => onSort(nextSort(column, sort))} className="inline-flex h-8 items-center gap-1 rounded transition-colors hover:text-text">
          {column.label}<SortMark dir={active ? sort.dir : undefined} />
        </button>
        {column.help && (
          <button type="button" aria-label={`Qué es ${column.label}`} aria-expanded={open !== ""} onClick={() => setOpen(open === "tap" ? "" : "tap")}
            className="hidden size-5 place-items-center rounded-full border border-line text-[10px] text-soft pointer-coarse:grid">?</button>
        )}
      </span>
      {open && column.help && <Tip anchor={cell} title={`${column.label}: ${column.name}`} text={column.help} />}
    </th>
  );
}

/** Doble flecha: la columna se puede ordenar. En la activa se enciende el sentido. */
const SortMark = ({ dir }: { dir?: Sort["dir"] }) => (
  <svg aria-hidden viewBox="0 0 8 12" width="7" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1.5 4.5 4 2l2.5 2.5" className={dir === "asc" ? "text-home" : dir ? "opacity-25" : "opacity-50"} />
    <path d="M1.5 7.5 4 10l2.5-2.5" className={dir === "desc" ? "text-home" : dir ? "opacity-25" : "opacity-50"} />
  </svg>
);

function Tip({ anchor, title, text }: { anchor: { current: HTMLElement | null }; title: string; text: string }) {
  const box = anchor.current?.getBoundingClientRect();
  if (!box) return null;
  const width = 250;
  const left = Math.min(Math.max(8, box.left + box.width / 2 - width / 2), window.innerWidth - width - 8);
  return createPortal(
    <div role="tooltip" style={{ left, top: box.bottom + 6, width }}
      className="pointer-events-none fixed z-50 rounded-xl border border-active bg-raised px-3 py-2 text-left text-[13px] leading-snug shadow-glow">
      <strong className="block font-semibold">{title}</strong><span className="text-soft">{text}</span>
    </div>,
    document.body,
  );
}

export const Delta = ({ value, digits = 1 }: { value: number; digits?: number }) => {
  const zero = Number(value.toFixed(digits)) === 0;
  return (
    <span className={zero ? "text-soft" : value > 0 ? "text-mint" : "text-rose"}>
      {zero ? "" : value > 0 ? "+" : "−"}{Math.abs(value).toFixed(digits)}
    </span>
  );
};
