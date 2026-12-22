"use client";
import { useEffect, useRef, useState } from "react";
import { decimal, percent } from "@/lib/format";
import { simulate, topScores } from "@/lib/markets";
import type { Matrix } from "@/lib/types";
import { buttonClass } from "./ui";

const TIMES = 10000;
const STEPS = 40;

export function Simulator({ matrix, home, away }: { matrix: Matrix; home: string; away: string }) {
  const [counts, setCounts] = useState<Matrix>();
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const run = () => {
    cancelAnimationFrame(frame.current);
    const steps = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : STEPS;
    let total = matrix.map((r) => r.map(() => 0));
    let step = 0;
    const tick = () => {
      const batch = simulate(matrix, TIMES / steps);
      total = total.map((r, h) => r.map((n, a) => n + batch[h][a]));
      setCounts(total);
      if (++step < steps) frame.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const played = counts?.flat().reduce((a, b) => a + b, 0) ?? 0;
  const done = played === TIMES;
  const share = (when: (h: number, a: number) => boolean) =>
    counts ? counts.reduce((s, r, h) => s + r.reduce((t, n, a) => t + (when(h, a) ? n : 0), 0), 0) / played : 0;
  const mean = (goals: (h: number, a: number) => number) =>
    counts ? counts.reduce((s, r, h) => s + r.reduce((t, n, a) => t + n * goals(h, a), 0), 0) / played : 0;
  const scores = counts ? topScores(counts, 6) : [];
  const rows: [string, string, string][] = [
    ["Gana", percent(share((h, a) => h > a)), percent(share((h, a) => h < a))],
    ["Goles de media", decimal(mean((h) => h), 2), decimal(mean((_, a) => a), 2)],
    ["Marca", percent(share((h) => h > 0)), percent(share((_, a) => a > 0))],
    ["Portería a cero", percent(share((_, a) => a === 0)), percent(share((h) => h === 0))],
  ];

  return (
    <div className="border-t border-line">
      <div className="grid justify-items-center gap-5 px-4 py-8" aria-live="polite" aria-busy={played > 0 && !done}>
        {counts ? (
          <>
            <p className="figures text-[clamp(96px,22vw,200px)] leading-[.8]">{scores[0].home}-{scores[0].away}</p>
            <p className="text-soft">{done ? `Marcador más repetido: ${percent(scores[0].p / played)} de 10,000 partidos` : `${played.toLocaleString("en-US")} partidos`}</p>
          </>
        ) : <p className="max-w-md text-center text-soft">Jugaremos este partido 10,000 veces con las probabilidades del modelo.</p>}
        <button type="button" onClick={run} className={buttonClass}>{counts ? "Simular otra vez" : "Simular partido"}</button>
      </div>
      {counts && (
        <div className="grid border-t border-line md:grid-cols-2">
          <table className="w-full self-start text-[15px]">
            <thead><tr className="h-11 text-[13px] text-soft [&>th]:font-medium"><th className="w-1/3 px-4 text-left sm:px-6">{home}</th><th><span className="sr-only">Dato</span></th><th className="w-1/3 px-4 text-right sm:px-6">{away}</th></tr></thead>
            <tbody>{rows.map(([name, x, y]) => (
              <tr key={name} className="h-13 border-t border-line"><td className="figures px-4 text-2xl sm:px-6">{x}</td><th scope="row" className="font-normal">{name}</th><td className="figures px-4 text-right text-2xl sm:px-6">{y}</td></tr>
            ))}</tbody>
          </table>
          <ol className="grid content-start gap-2.5 border-line px-4 py-5 max-md:border-t sm:px-6 md:border-l">
            {scores.map((s) => (
              <li key={`${s.home}-${s.away}`} className="grid grid-cols-[44px_1fr_44px] items-center gap-3">
                <span className="figures text-xl">{s.home}-{s.away}</span>
                <span className="h-4 bg-ink"><span className={`block h-full ${s.home > s.away ? "bg-home" : s.home < s.away ? "bg-away" : "bg-draw"}`} style={{ width: `${(s.p / scores[0].p) * 100}%` }} /></span>
                <span className="text-right text-sm text-soft">{percent(s.p / played)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
