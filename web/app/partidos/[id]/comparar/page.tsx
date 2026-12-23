import type { Metadata } from "next";
import { MatchHead, MatchInfo } from "@/components/match-head";
import { MatchTabs } from "@/components/match-tabs";
import { Form, Panel } from "@/components/ui";
import { getSeason, getTeamMetrics, getTeamRatings } from "@/lib/data";
import { decimal, percent } from "@/lib/format";
import { requireMatch } from "@/lib/page-match";
import { advancedTable, type TeamStats as Row } from "@/lib/advanced";
import { note } from "@/lib/data-source";
import { streak } from "@/lib/stats";

export const metadata: Metadata = { title: "Comparar equipos" };

const STREAK = { W: "victorias", D: "empates", L: "derrotas" };
const ONE = { W: "victoria", D: "empate", L: "derrota" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const match = await requireMatch(params);
  const [season, metrics, ratings] = await Promise.all([getSeason(), getTeamMetrics(match.season.label), getTeamRatings()]);
  const rows = advancedTable(season, metrics, ratings);
  const position = (id: number) => rows.findIndex((r) => r.team.id === id) + 1;
  const [h, a] = [match.home, match.away].map((t) => rows.find((r) => r.team.id === t.id));
  if (!h || !a) return <><MatchTabs match={match} page="compare" /><MatchHead match={match} forms={[[], []]} foot="Estos equipos no comparten la temporada actual."><MatchInfo match={match} /></MatchHead></>;

  const per = (value: (r: Row) => number) => (r: Row) => (r.played ? value(r) / r.played : 0);
  // [nombre, valor, formato, menos es mejor]
  const stats: [string, (r: Row) => number, (n: number) => string, boolean?][] = [
    ["Posición", (r) => position(r.team.id), String, true],
    ["Fuerza (Elo)", (r) => r.elo, (n) => decimal(n, 0)],
    ["Puntos", (r) => r.points, String],
    ["Puntos esperados", (r) => r.xpts, decimal],
    ["Puntos en casa", (r) => r.homePoints, String],
    ["Puntos fuera", (r) => r.awayPoints, String],
    ["Goles por partido", per((r) => r.goalsFor), (n) => decimal(n, 2)],
    ["Goles recibidos por partido", per((r) => r.goalsAgainst), (n) => decimal(n, 2), true],
    ["xG por partido", (r) => r.xg / r.measured, (n) => decimal(n, 2)],
    ["xGA por partido", (r) => r.xga / r.measured, (n) => decimal(n, 2), true],
    ["Posesión", (r) => r.possession, (n) => `${decimal(n)}%`],
    ["PPDA", (r) => r.ppda, decimal, true],
    ["Porterías a cero", (r) => r.cleanSheets, String],
    ["Partidos con más de 2.5 goles", per((r) => r.over25), percent],
    ["Partidos en que marcan los dos", per((r) => r.btts), percent],
  ];
  const run = (r: Row) => { const s = streak(r.form); return s ? `${s.length} ${s.length === 1 ? ONE[s.result] : STREAK[s.result]}` : "–"; };
  const simulated: Record<string, string> = {
    "xG por partido": note(["xg"]), "xGA por partido": note(["xga"]), Posesión: note(["possession"]), PPDA: note(["ppda"]),
  };
  const neutral = new Set(["Partidos con más de 2.5 goles", "Partidos en que marcan los dos"]);

  return (
    <>
    <MatchTabs match={match} page="compare" />
    <div className="mx-auto grid max-w-[1080px] grid-cols-1 gap-4">
      <MatchHead match={match} forms={[h.form, a.form]}><MatchInfo match={match} /></MatchHead>
      <Panel>
        <dl>
          {stats.map(([name, value, format, lower]) => {
            const [x, y] = [value(h), value(a)];
            const best = neutral.has(name) || x === y || Number.isNaN(x - y) ? 0 : (x > y) !== Boolean(lower) ? 1 : 2;
            const top = Math.max(x, y) || 1;
            // En la posicion, la barra mas larga es la del mejor.
            const size = (n: number) => (name === "Posición" ? (rows.length + 1 - n) / rows.length : n / top);
            return (
              <div key={name} className="grid grid-cols-[64px_1fr_64px] items-center gap-x-4 border-b border-white/[0.06] px-4 py-3 last:border-0 sm:grid-cols-[80px_1fr_80px] sm:px-6">
                <dd className={`figures order-1 text-lg ${best === 2 ? "text-soft" : ""}`}>{format(x)}</dd>
                <div className="order-2">
                  <dt className="mb-1.5 text-center text-sm">{name}{simulated[name] && <span className="text-xs text-soft"> • {simulated[name]}</span>}</dt>
                  <div className="grid grid-cols-2 gap-[2px]" aria-hidden>
                    <span className="flex h-1.5 justify-end overflow-hidden rounded-full bg-raised"><span className="bg-home" style={{ width: percent(size(x)), opacity: best === 2 ? 0.45 : 1 }} /></span>
                    <span className="flex h-1.5 overflow-hidden rounded-full bg-raised"><span className="bg-away" style={{ width: percent(size(y)), opacity: best === 1 ? 0.45 : 1 }} /></span>
                  </div>
                </div>
                <dd className={`figures order-3 text-right text-lg ${best === 1 ? "text-soft" : ""}`}>{format(y)}</dd>
              </div>
            );
          })}
        </dl>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-white/[0.06] px-4 py-4 sm:px-6">
          <div className="grid gap-2"><Form results={h.form} /><span className="text-sm text-soft">{run(h)}</span></div>
          <span className="text-sm">Racha</span>
          <div className="grid justify-items-end gap-2"><Form results={a.form} /><span className="text-sm text-soft">{run(a)}</span></div>
        </div>
      </Panel>
    </div>
    </>
  );
}
