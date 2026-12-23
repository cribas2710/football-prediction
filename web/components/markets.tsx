"use client";
import { useState } from "react";
import { fairOdds, percent } from "@/lib/format";
import type { Market } from "@/lib/markets";
import { ChevronDown } from "./icons";
import { Panel, Segmented, Trial } from "./ui";

const FORMAT = [["percent", "%"], ["fair", "Cuota justa"]] as const;

/** 1X2, doble oportunidad y empate no valido, con la cuota justa debajo. */
export function ResultMarkets({ groups }: { groups: Market[] }) {
  return (
    <Panel title="Probabilidades" id="probabilidades">
      {groups.map((g) => (
        <div key={g.name} className="border-b border-white/[0.06] px-4 py-4 last:border-0 sm:px-5">
          <h3 className="mb-2.5 text-sm">{g.name}</h3>
          <ul className={`grid gap-2.5 ${g.items.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2"}`}>
            {g.items.map((i) => (
              <li key={i.name}>
                <span className="flex items-center justify-between gap-2 rounded-lg border border-line bg-raised px-3 py-2 text-sm">
                  <span className="truncate text-soft" title={i.name}>{i.name}</span><span className="figures">{percent(i.p)}</span>
                </span>
                <span className="mt-1 block pl-0.5 text-xs text-soft">Cuota justa: {fairOdds(i.p)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Panel>
  );
}

export function GoalMarkets({ groups }: { groups: Market[] }) {
  const [format, setFormat] = useState<"percent" | "fair">("percent");
  const show = format === "fair" ? fairOdds : percent;
  return (
    <Panel title={<span className="flex items-center gap-2.5">Goles <Trial /></span>} action={<Segmented label="Formato" value={format} onChange={setFormat} options={FORMAT} />}>
      {groups.map((g, i) => (
        <details key={g.name} open={i < 2} className="group border-b border-white/[0.06] last:border-0">
          <summary className="flex h-12 items-center justify-between px-4 text-sm font-semibold transition-colors hover:bg-raised sm:px-5">
            {g.name}<ChevronDown size={16} className="text-soft transition-transform group-open:rotate-180" />
          </summary>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-3 px-4 pb-4 sm:px-5">
            {g.items.map((item, n) => (
              <li key={item.name}>
                <span className="flex justify-between gap-2 text-[13px]"><span className="truncate text-soft">{item.name}</span><span className="figures text-sm">{show(item.p)}</span></span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden><span className={`block h-full rounded-full ${n % 2 ? "bg-away" : "bg-home"}`} style={{ width: percent(item.p) }} /></span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </Panel>
  );
}
