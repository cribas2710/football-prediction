import type { Metadata } from "next";
import { MatchHead } from "@/components/match-head";
import { Form, Panel } from "@/components/ui";
import { getSeason } from "@/lib/data";
import { decimal, percent } from "@/lib/format";
import { requireMatch } from "@/lib/page-match";
import { leagueTable, streak, type Row } from "@/lib/stats";

export const metadata: Metadata = { title: "Comparar equipos" };

const STREAK = { W: "victorias", D: "empates", L: "derrotas" };
const ONE = { W: "victoria", D: "empate", L: "derrota" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const match = await requireMatch(params);
  const rows = leagueTable(await getSeason());
  const position = (id: number) => rows.findIndex((r) => r.team.id === id) + 1;
  const [h, a] = [match.home, match.away].map((t) => rows.find((r) => r.team.id === t.id));
  if (!h || !a) return <MatchHead match={match} back><p className="border-t border-line px-5 py-6 text-soft">Estos equipos no comparten la temporada actual.</p></MatchHead>;

  const per = (value: (r: Row) => number) => (r: Row) => (r.played ? value(r) / r.played : 0);
  // [nombre, valor, formato, menos es mejor]
  const stats: [string, (r: Row) => number, (n: number) => string, boolean?][] = [
    ["Posición", (r) => position(r.team.id), String, true],
    ["Puntos", (r) => r.points, String],
    ["Puntos esperados", (r) => r.expected, decimal],
    ["Puntos en casa", (r) => r.homePoints, String],
    ["Puntos fuera", (r) => r.awayPoints, String],
    ["Goles por partido", per((r) => r.goalsFor), (n) => decimal(n, 2)],
    ["Goles recibidos por partido", per((r) => r.goalsAgainst), (n) => decimal(n, 2), true],
    ["Porterías a cero", (r) => r.cleanSheets, String],
    ["Partidos con más de 2.5 goles", per((r) => r.over25), percent],
    ["Partidos en que marcan los dos", per((r) => r.btts), percent],
  ];
  const run = (r: Row) => { const s = streak(r.form); return s ? `${s.length} ${s.length === 1 ? ONE[s.result] : STREAK[s.result]}` : "–"; };
  const neutral = new Set(["Partidos con más de 2.5 goles", "Partidos en que marcan los dos"]);

  return (
    <div className="mx-auto grid max-w-[980px] gap-4">
      <MatchHead match={match} back />
      <Panel>
        <dl>
          {stats.map(([name, value, format, lower]) => {
            const [x, y] = [value(h), value(a)];
            const best = neutral.has(name) || x === y ? 0 : (x > y) !== Boolean(lower) ? 1 : 2;
            const top = Math.max(x, y) || 1;
            // En la posicion, la barra mas larga es la del mejor.
            const size = (n: number) => (name === "Posición" ? (rows.length + 1 - n) / rows.length : n / top);
            return (
              <div key={name} className="grid grid-cols-[64px_1fr_64px] items-center gap-x-4 border-b border-line px-4 py-3 last:border-0 sm:grid-cols-[80px_1fr_80px] sm:px-6">
                <dd className={`figures order-1 text-2xl ${best === 2 ? "text-soft" : ""}`}>{format(x)}</dd>
                <div className="order-2">
                  <dt className="mb-1.5 text-center text-sm">{name}</dt>
                  <div className="grid grid-cols-2 gap-[2px]" aria-hidden>
                    <span className="flex h-1.5 justify-end bg-ink"><span className="bg-home" style={{ width: percent(size(x)), opacity: best === 2 ? 0.45 : 1 }} /></span>
                    <span className="flex h-1.5 bg-ink"><span className="bg-away" style={{ width: percent(size(y)), opacity: best === 1 ? 0.45 : 1 }} /></span>
                  </div>
                </div>
                <dd className={`figures order-3 text-right text-2xl ${best === 1 ? "text-soft" : ""}`}>{format(y)}</dd>
              </div>
            );
          })}
        </dl>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-line px-4 py-4 sm:px-6">
          <div className="grid gap-2"><Form results={h.form} /><span className="text-sm text-soft">{run(h)}</span></div>
          <span className="text-sm">Racha</span>
          <div className="grid justify-items-end gap-2"><Form results={a.form} /><span className="text-sm text-soft">{run(a)}</span></div>
        </div>
      </Panel>
    </div>
  );
}
