"use client";
import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { kitOf } from "@/lib/kits";
import { freeLabels } from "@/lib/stats";
import { Kit } from "./kit";

export type Point = { x: number; y: number; name: string; team?: string; size?: number; detail: string };

type Marked = Point & { label: boolean };

const TICK = { fill: "var(--color-soft)", fontSize: 13 };

export function Plot({ points, x, y, domain, ticks, reversed = false, diagonal = false, middle, format = "number" }: {
  points: Point[]; x: string; y: string; domain: { x: [number, number]; y: [number, number] };
  ticks: { x: number[]; y: number[] }; reversed?: boolean;
  diagonal?: boolean; middle?: { x: number; y: number }; format?: "number" | "whole" | "percent";
}) {
  const tick = (v: number) => (format === "percent" ? `${Math.round(v * 100)}%` : v.toFixed(format === "whole" ? 0 : 1));
  const labels = freeLabels(points, domain);
  const data = points.map((p, i) => ({ ...p, label: labels[i] }));
  return (
    <figure className="px-3 pt-4 pb-4 sm:px-5">
      <p className="mb-2 text-[13px] text-soft">{y}</p>
      <div className="h-[340px] sm:h-[400px]">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 340 }}>
          <ScatterChart margin={{ top: 12, right: 16, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="var(--color-line)" strokeOpacity={0.6} />
            <XAxis type="number" dataKey="x" domain={domain.x} ticks={ticks.x} tick={TICK} tickFormatter={tick} tickLine={false} axisLine={{ stroke: "var(--color-line)" }} />
            <YAxis type="number" dataKey="y" domain={domain.y} ticks={ticks.y} reversed={reversed} tick={TICK} tickFormatter={tick} tickLine={false} axisLine={false} />
            {diagonal && <ReferenceLine segment={[{ x: domain.x[0], y: domain.y[0] }, { x: domain.x[1], y: domain.y[1] }]} stroke="var(--color-soft)" strokeWidth={1.5} strokeDasharray="6 4" />}
            {middle && <ReferenceLine x={middle.x} stroke="var(--color-soft)" strokeWidth={1.5} strokeDasharray="6 4" />}
            {middle && <ReferenceLine y={middle.y} stroke="var(--color-soft)" strokeWidth={1.5} strokeDasharray="6 4" />}
            <Tooltip cursor={false} isAnimationActive={false} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined;
              return active && p ? (
                <div className="border border-line bg-ink px-3 py-2 text-sm"><strong className="block">{p.name}</strong><span className="text-soft">{p.detail}</span></div>
              ) : null;
            }} />
            <Scatter data={data} isAnimationActive={false} shape={(props: { cx?: number; cy?: number; payload?: Marked }) => <Mark {...props} />} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-right text-[13px] text-soft">{x}</p>
      <div className="sr-only"><table>
        <caption>{y} y {x}</caption>
        <tbody>{points.map((p) => <tr key={p.name}><th>{p.name}</th><td>{p.detail}</td></tr>)}</tbody>
      </table></div>
    </figure>
  );
}

function Mark({ cx = 0, cy = 0, payload }: { cx?: number; cy?: number; payload?: Marked }) {
  if (!payload) return null;
  if (!payload.team) return <circle cx={cx} cy={cy} r={payload.size ?? 6} fill="var(--color-home)" stroke="var(--color-panel)" strokeWidth={2} />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={17} fill="transparent" />
      <g transform={`translate(${cx - 11} ${cy - 14})`}><Kit team={payload.team} size={22} /></g>
      {payload.label && <text x={cx} y={cy + 19} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--color-text)" stroke="var(--color-panel)" strokeWidth={3} paintOrder="stroke">
        {kitOf(payload.team).code}
      </text>}
    </g>
  );
}
