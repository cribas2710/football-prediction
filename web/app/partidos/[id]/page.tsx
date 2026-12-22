import type { Metadata } from "next";
import Link from "next/link";
import { Kickoff } from "@/components/clock";
import { Kit } from "@/components/kit";
import { Markets } from "@/components/markets";
import { MatchHead } from "@/components/match-head";
import { Pitch } from "@/components/pitch";
import { buttonClass, Panel, quietButtonClass } from "@/components/ui";
import { getMeetings, getSeason } from "@/lib/data";
import { decimal } from "@/lib/format";
import { shortName } from "@/lib/kits";
import { markets } from "@/lib/markets";
import { requireMatch } from "@/lib/page-match";
import { meetings, trends } from "@/lib/stats";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await requireMatch(params);
  return { title: `${shortName(m.home.name)} - ${shortName(m.away.name)}` };
}

export default async function Page({ params }: Props) {
  const match = await requireMatch(params);
  const [season, h2h] = await Promise.all([getSeason(), getMeetings(match.home.id, match.away.id, match.kickoff_at)]);
  const before = season.filter((m) => m.kickoff_at < match.kickoff_at);
  const [home, away] = [shortName(match.home.name), shortName(match.away.name)];
  const summary = meetings(h2h, match.home.id);
  const list = trends(before, { ...match.home, name: home }, { ...match.away, name: away }).filter((t) => t.share >= 0.5).slice(0, 6);
  const f = match.forecast;

  return (
    <div className="grid grid-cols-1 gap-4">
      <MatchHead match={match}>
        {f && <Pitch forecast={f} home={home} away={away} tall />}
        {f && (
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <p><span className="text-soft">Goles esperados</span> <span className="figures ml-2 text-2xl">{decimal(f.lambda_home)} - {decimal(f.lambda_away)}</span></p>
            {match.status === "finished" && <p className="text-sm text-soft">Recalculado con datos anteriores al partido</p>}
            <Link href={`/partidos/${match.id}/simular`} className={buttonClass}>Simular partido</Link>
          </div>
        )}
      </MatchHead>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {f && <Markets groups={markets(f.score_matrix, home, away)} />}
        <div className="grid grid-cols-1 gap-4">
          <Panel title="Últimos enfrentamientos">
            {h2h.length ? (
              <>
                <ul className="px-4 py-2 sm:px-5">
                  {h2h.map((m) => (
                    <li key={m.id} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2">
                      <span className="flex min-w-0 items-center justify-end gap-2 truncate">{shortName(m.home.name)}<Kit team={m.home.name} size={20} /></span>
                      <span className="figures w-12 bg-raised py-0.5 text-center text-lg" title={m.season.label}>{m.home_goals}-{m.away_goals}</span>
                      <span className="flex min-w-0 items-center gap-2 truncate"><Kit team={m.away.name} size={20} />{shortName(m.away.name)}<span className="ml-auto hidden text-[13px] text-soft sm:inline"><Kickoff iso={m.kickoff_at} precise={false} /> {m.kickoff_at.slice(0, 4)}</span></span>
                    </li>
                  ))}
                </ul>
                <dl className="grid grid-cols-3 border-t border-line text-center">
                  {[
                    [`${summary.wins}-${summary.draws}-${summary.losses}`, `${home}, empate, ${away}`],
                    [`${summary.over25}/${summary.total}`, "Más de 2.5 goles"],
                    [`${summary.btts}/${summary.total}`, "Marcan los dos"],
                  ].map(([value, label]) => (
                    <div key={label} className="flex flex-col-reverse justify-end px-2 py-4 not-first:border-l not-first:border-line">
                      <dt className="text-[13px] text-soft">{label}</dt><dd className="figures text-3xl">{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : <p className="px-5 py-6 text-soft">No hay enfrentamientos guardados desde 2010.</p>}
            <div className="border-t border-line p-4 sm:px-5"><Link href={`/partidos/${match.id}/comparar`} className={`${quietButtonClass} w-full`}>Comparar equipos</Link></div>
          </Panel>
          {list.length > 0 && (
            <Panel title="Tendencias" action={<span className="text-[13px] text-soft">Últimos 10 partidos de cada uno</span>}>
              <ul className="px-4 py-2 sm:px-5">
                {list.map((t) => (
                  <li key={t.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 py-2.5">
                    <span>{t.text}</span><span className="figures text-lg">{t.count} de {t.total}</span>
                    <span className="col-span-2 flex h-1.5 gap-[2px]" aria-hidden>
                      {Array.from({ length: t.total }, (_, i) => (
                        <span key={i} className={`flex-1 -skew-x-[24deg] ${i >= t.count ? "bg-raised" : t.side === "home" ? "bg-home" : t.side === "away" ? "bg-away" : "bg-soft"}`} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
