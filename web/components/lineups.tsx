import type { Lineup, Starter } from "@/lib/lineup";
import { kitOf, shortName } from "@/lib/kits";
import { surname } from "@/lib/players";
import { note } from "@/lib/data-source";
import { Panel } from "./ui";

/** Campo en perspectiva: arriba es mas estrecho. `flip` para el visitante, que ataca hacia la izquierda. */
const place = (p: Starter, flip: boolean) => {
  const depth = p.y / 100;
  const inset = 13 * (1 - depth);
  const x = flip ? 100 - p.x : p.x;
  return { left: `${inset + (x / 100) * (100 - 2 * inset)}%`, top: `${14 + depth * 70}%` };
};

export const ink = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 150 ? "#0c1222" : "#ffffff";
};

export function Shirt({ team, number, size = 30 }: { team: string; number: number; size?: number }) {
  const { body, second } = kitOf(team);
  return (
    <span className="grid shrink-0 place-items-center rounded-full text-xs font-bold shadow-[0_2px_8px_rgb(0_0_0/0.4)]"
      style={{ width: size, height: size, background: body, color: ink(body), border: `2px solid ${second === "#1b1b1f" ? "#94a3b8" : second}` }}>{number}</span>
  );
}

function Field({ xi, flip = false }: { xi: Lineup; flip?: boolean }) {
  return (
    <div className="min-w-0">
      <p className={`mb-2 text-sm font-semibold ${flip ? "lg:text-right" : ""}`}>{shortName(xi.team)} ({xi.formation})</p>
      <div className="relative h-[300px]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
          <g fill="none" stroke="rgb(110 145 255 / .3)" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
            <path d="M13 8H87L100 95H0Z" fill="rgb(110 145 255 / .05)" vectorEffect="non-scaling-stroke" />
            <path d="M50 8V95" vectorEffect="non-scaling-stroke" /><ellipse cx="50" cy="48" rx="8.5" ry="15" vectorEffect="non-scaling-stroke" />
            <path d="M10 27H23L18.5 73H3.5M90 27H77L81.5 73H96.5" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        <ul>
          {xi.starters.map((p) => (
            <li key={p.id} title={p.name} className="absolute grid w-22 -translate-x-1/2 -translate-y-1/2 justify-items-center gap-0.5 text-center" style={place(p, flip)}>
              <Shirt team={xi.team} number={p.number} />
              <span className="max-w-full truncate text-xs font-medium [text-shadow:0_1px_4px_#060913]">{surname(p.name)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Lineups({ home, away, duel }: { home: Lineup; away: Lineup; duel?: string }) {
  return (
    <Panel title="Posibles alineaciones — XI probable" note={note(["lineups"]) && "Plantillas reales • Once, dibujo y dorsales simulados"}>
      <div className="grid grid-cols-1 items-center gap-6 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4">
        <Field xi={home} />
        {duel && <p className="justify-self-center rounded-xl border border-line bg-raised px-4 py-3 text-center text-sm font-medium lg:max-w-36">{duel}</p>}
        <Field xi={away} flip />
      </div>
      <p className="border-t border-white/[0.06] px-4 py-3 text-[13px] text-soft sm:px-5"><span className="font-semibold text-text">Bajas y dudas:</span> todavía sin fuente de lesiones.</p>
    </Panel>
  );
}
