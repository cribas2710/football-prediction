"use client";
import Link from "next/link";
import { useState } from "react";
import { percent } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { calibration, favourite, hitRate, isFinished, outcomeOf } from "@/lib/stats";
import type { Match } from "@/lib/types";
import { Kickoff } from "./clock";
import { Kit } from "./kit";
import { Plot } from "./scatter";
import { Panel, Segmented } from "./ui";

const TENTHS = [0, 0.2, 0.4, 0.6, 0.8, 1];

/** En vivo y recalculado nunca se mezclan en una misma cifra. */
export function History({ live, replay }: { live: Match[]; replay: Match[] }) {
  const [recalculated, setRecalculated] = useState(live.length === 0);
  const matches = (recalculated ? replay : live).filter((m) => isFinished(m) && m.forecast)
    .toSorted((a, b) => b.kickoff_at.localeCompare(a.kickoff_at));
  const [shown, setShown] = useState(12);
  const rate = hitRate(matches);
  const bins = calibration(matches);
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Historial</h1>
        <Segmented value={recalculated ? "replay" : "live"} onChange={(v) => setRecalculated(v === "replay")} options={[["live", "En vivo"], ["replay", "Recalculado"]]} label="Origen" />
      </div>
      <p className="max-w-[90ch] text-soft">
        {recalculated
          ? "Partidos ya jugados, calculados después con lo que se sabía 24 horas antes. No son predicciones en vivo."
          : "Predicciones guardadas antes de cada partido. No se pueden editar ni borrar."}
      </p>
      {!matches.length ? (
        <p className="card px-5 py-10 text-center">Las primeras predicciones en vivo llegan con la próxima jornada.</p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="grid grid-cols-1 gap-4">
            <Panel title="Acierto del resultado más probable">
              <div className="flex items-end gap-4 px-4 py-5 sm:px-5">
                <span className="figures text-7xl leading-none">{percent(rate.share)}</span>
                <span className="text-soft">{rate.hits} de {rate.total} partidos</span>
              </div>
            </Panel>
            <Panel title="Previsto y ocurrido">
              <Plot diagonal format="percent" x="Lo que dijo el modelo" y="Lo que ocurrió"
                domain={{ x: [0, 1], y: [0, 1] }} ticks={{ x: TENTHS, y: TENTHS }}
                points={bins.map((b) => ({
                  x: b.predicted, y: b.observed, size: 5 + Math.sqrt(b.count) * 0.7, name: `Previsto ${percent(b.predicted)}`,
                  detail: `Ocurrió ${percent(b.observed)} (${b.count} casos)`,
                }))} />
              <p className="px-4 pb-4 text-sm text-soft sm:px-5">Cuanto más cerca de la línea, mejor.</p>
            </Panel>
          </div>
          <Panel title="Partido a partido" action={<span className="text-[13px] text-soft">Probabilidad de lo que pasó</span>}>
            <ol>
              {matches.slice(0, shown).map((m) => {
                const real = outcomeOf(m);
                const p = m.forecast![`p_${real}`];
                const hit = favourite(m.forecast!) === real;
                return (
                  <li key={m.id} className="border-b border-white/[0.06] last:border-0">
                    <Link href={`/partidos/${m.id}`} className="grid grid-cols-[1fr_96px] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-raised sm:px-5">
                      <span className="flex min-w-0 items-center gap-2">
                        <Kit team={m.home.name} size={18} /><span className="truncate">{shortName(m.home.name)}</span>
                        <span className="figures text-lg">{m.home_goals}-{m.away_goals}</span>
                        <span className="truncate">{shortName(m.away.name)}</span><Kit team={m.away.name} size={18} />
                      </span>
                      <span className="text-right text-[13px] text-soft"><Kickoff iso={m.kickoff_at} precise={false} /></span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden><span className={`block h-full ${hit ? "bg-home" : "bg-draw"}`} style={{ width: percent(p) }} /></span>
                      <span className="text-right text-sm">{percent(p)} <span className="text-soft">{hit ? "Acierto" : "Fallo"}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            {shown < matches.length && <button type="button" onClick={() => setShown(shown + 20)} className="h-12 w-full border-t border-white/[0.06] font-medium text-soft transition-colors hover:bg-raised hover:text-text">Ver más</button>}
          </Panel>
        </div>
      )}
    </div>
  );
}
