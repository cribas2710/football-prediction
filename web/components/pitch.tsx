import { percent } from "@/lib/format";
import type { Probabilities } from "@/lib/types";

const W = 1050;
const LEAN = 34;

/** El campo se reparte segun la probabilidad: mas territorio, mas opciones. */
export function Pitch({ forecast, home, away, tall = false }: {
  forecast: Probabilities; home: string; away: string; tall?: boolean;
}) {
  const H = tall ? 350 : 330;
  const a = forecast.p_home * W;
  const b = (forecast.p_home + forecast.p_draw) * W;
  const areas = [
    { from: 0, to: a, fill: "var(--color-home)", p: forecast.p_home },
    { from: a, to: b, fill: "var(--color-draw)", p: forecast.p_draw },
    { from: b, to: W, fill: "var(--color-away)", p: forecast.p_away },
  ];
  const edge = (x: number) => (x === 0 || x === W ? [x, x] : [x + LEAN, x - LEAN]);
  const mid = H / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block w-full"
      aria-label={`${home} ${percent(forecast.p_home)}, empate ${percent(forecast.p_draw)}, ${away} ${percent(forecast.p_away)}`}>
      {areas.map(({ from, to, fill }) => {
        const [left, right] = [edge(from), edge(to)];
        const gap = [from === 0 ? 0 : 3, to === W ? 0 : 3];
        return (
          <polygon key={fill} fill={fill}
            points={`${left[0] + gap[0]},0 ${right[0] - gap[1]},0 ${right[1] - gap[1]},${H} ${left[1] + gap[0]},${H}`} />
        );
      })}
      <g fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="2.5">
        <path d={`M${W / 2} 0V${H}`} />
        <circle cx={W / 2} cy={mid} r={H * 0.24} />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? `translate(${W} 0) scale(-1 1)` : undefined}>
            <path d={`M0 ${mid - H * 0.34}H150V${mid + H * 0.34}H0 M0 ${mid - H * 0.16}H52V${mid + H * 0.16}H0`} />
            <path d={`M150 ${mid - H * 0.12}Q182 ${mid} 150 ${mid + H * 0.12}`} />
          </g>
        ))}
      </g>
      {areas.map(({ from, to, fill, p }) => (
        <text key={fill} x={(from + to) / 2} y={mid} dy=".35em" textAnchor="middle" fill="#fff" aria-hidden
          className="figures" fontSize={Math.min(tall ? 138 : 118, (to - from) * 0.5)}>
          {percent(p)}
        </text>
      ))}
    </svg>
  );
}

/** Version en miniatura para listas. */
export function Territory({ forecast }: { forecast: Probabilities }) {
  return (
    <div className="flex h-1.5 gap-[2px] -skew-x-[24deg]" aria-hidden>
      <span className="bg-home" style={{ flexGrow: forecast.p_home }} />
      <span className="bg-draw" style={{ flexGrow: forecast.p_draw }} />
      <span className="bg-away" style={{ flexGrow: forecast.p_away }} />
    </div>
  );
}
