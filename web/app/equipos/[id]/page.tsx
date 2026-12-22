import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Kit } from "@/components/kit";
import { MatchLine } from "@/components/match-line";
import { Form, Panel } from "@/components/ui";
import { getSeason } from "@/lib/data";
import { decimal } from "@/lib/format";
import { isFinished, leagueTable } from "@/lib/stats";

type Props = { params: Promise<{ id: string }> };

async function load(params: Props["params"]) {
  const id = Number((await params).id);
  const season = await getSeason();
  const rows = leagueTable(season);
  const index = rows.findIndex((r) => r.team.id === id);
  if (index < 0) notFound();
  return { row: rows[index], position: index + 1, games: season.filter((m) => m.home.id === id || m.away.id === id) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await load(params)).row.team.name };
}

export default async function Page({ params }: Props) {
  const { row, position, games } = await load(params);
  const facts = [
    [`${position}.º`, "Posición"], [row.points, "Puntos"], [decimal(row.expected), "Puntos esperados"],
    [row.goalsFor, "Goles a favor"], [row.goalsAgainst, "Goles en contra"], [row.cleanSheets, "Porterías a cero"],
  ];
  return (
    <div className="grid grid-cols-1 gap-4">
      <section className="card">
        <div className="flex flex-wrap items-center gap-5 px-4 py-6 sm:px-6">
          <Kit team={row.team.name} size={88} />
          <h1 className="text-3xl sm:text-4xl">{row.team.name}</h1>
          <div className="sm:ml-auto"><Form results={row.form} /></div>
        </div>
        <dl className="grid grid-cols-3 border-t border-white/[0.06] md:grid-cols-6">
          {facts.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end px-4 py-4 sm:px-6"><dt className="text-[13px] text-soft">{label}</dt><dd className="figures text-3xl">{value}</dd></div>
          ))}
        </dl>
      </section>
      <div className="grid grid-cols-1 gap-4">
        <Panel title="Próximos partidos"><div className="grid gap-2 p-3">{games.filter((m) => m.status === "scheduled").slice(0, 5).map((m) => <MatchLine key={m.id} match={m} dated />)}</div></Panel>
        <Panel title="Últimos resultados"><div className="grid gap-2 p-3">{games.filter(isFinished).slice(-5).reverse().map((m) => <MatchLine key={m.id} match={m} dated />)}</div></Panel>
      </div>
    </div>
  );
}
