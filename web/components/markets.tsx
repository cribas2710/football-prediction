"use client";
import { Fragment, useState } from "react";
import { fairOdds, percent } from "@/lib/format";
import type { Market } from "@/lib/markets";
import { Switch } from "./standings";
import { Panel, Trial } from "./ui";

export function Markets({ groups }: { groups: Market[] }) {
  const [odds, setOdds] = useState(false);
  const show = odds ? fairOdds : percent;
  return (
    <Panel title="Probabilidades" action={<Switch value={odds} onChange={setOdds} options={["%", "Cuota justa"]} label="Formato" />}>
      {groups.map((g, i) => (
        <Fragment key={g.name}>
        {g.trial && !groups[i - 1]?.trial && <p className="flex items-center gap-3 border-b border-line bg-ink px-4 py-2.5 text-sm text-soft sm:px-5">Goles <Trial /></p>}
        <details open={i === 0 || g.name === "Total de goles"} className="group border-b border-line last:border-0">
          <summary className="flex h-12 items-center gap-3 px-4 font-medium transition-colors hover:bg-raised sm:px-5">
            {g.name}
            <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden className="ml-auto text-soft transition-transform group-open:rotate-180"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          </summary>
          <ul className={`grid gap-[3px] px-4 pb-4 sm:px-5 ${g.items.length === 3 ? "sm:grid-cols-3" : "grid-cols-2"} ${g.name === "Marcador exacto" ? "sm:grid-cols-4" : ""}`}>
            {g.items.map((item) => (
              <li key={item.name} className="relative flex items-center justify-between gap-2 bg-ink px-3 py-2.5">
                <span className="absolute inset-y-0 left-0 bg-home/25" style={{ width: percent(item.p) }} aria-hidden />
                <span className="relative min-w-0 truncate text-sm text-soft" title={item.name}>{item.name}</span>
                <span className="figures relative text-lg">{show(item.p)}</span>
              </li>
            ))}
          </ul>
        </details>
        </Fragment>
      ))}
    </Panel>
  );
}
