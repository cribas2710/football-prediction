import Link from "next/link";
import { percent } from "@/lib/format";
import { kitOf, shortName } from "@/lib/kits";
import { surname } from "@/lib/players";
import type { Match } from "@/lib/types";
import { Kickoff } from "./clock";
import { Kit } from "./kit";
import { ResultBar } from "./ui";

/** Partido estelar: compacto para que la clasificacion se vea sin bajar. */
export function Hero({ match, players, photos = [] }: { match: Match; players: [string | undefined, string | undefined]; photos?: (string | undefined)[] }) {
  const f = match.forecast!;
  const [home, away] = [shortName(match.home.name), shortName(match.away.name)];
  const glow = (team: string, side: string) => `radial-gradient(60% 130% at ${side} 60%, color-mix(in srgb, ${kitOf(team).body} 42%, transparent), transparent 70%)`;
  return (
    <Link href={`/partidos/${match.id}`} className="card group relative block h-[188px] overflow-hidden transition-colors hover:border-active"
      style={{ backgroundImage: `${glow(match.home.name, "0%")}, ${glow(match.away.name, "100%")}, linear-gradient(180deg, #0c1222, #090e1b)` }}>
      <Figure team={match.home.name} name={players[0]} playerImageUrl={photos[0]} />
      <Figure team={match.away.name} name={players[1]} playerImageUrl={photos[1]} right />
      <div className="relative mx-auto flex h-full max-w-[440px] flex-col justify-center gap-3 px-4 max-sm:max-w-none">
        <p className="text-center text-[11px] font-medium tracking-wide text-soft">PARTIDO ESTELAR • {match.season.competition.name}</p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <span className="flex min-w-0 flex-col items-center gap-1 text-sm font-semibold"><Kit team={match.home.name} size={40} /><span className="max-w-full truncate">{home}</span></span>
          <span className="text-center text-base font-semibold sm:text-lg"><Kickoff iso={match.kickoff_at} precise={match.kickoff_precision === "time"} /></span>
          <span className="flex min-w-0 flex-col items-center gap-1 text-sm font-semibold"><Kit team={match.away.name} size={40} /><span className="max-w-full truncate">{away}</span></span>
        </div>
        <div>
          <ResultBar parts={[[f.p_home, "bg-home"], [f.p_draw, "bg-draw"], [f.p_away, "bg-away"]]} />
          <p className="mt-1.5 flex justify-between text-[13px]">
            <span><b className="font-semibold">{percent(f.p_home)}</b> <span className="text-soft">Local</span></span>
            <span><b className="font-semibold">{percent(f.p_draw)}</b> <span className="text-soft">Empate</span></span>
            <span><b className="font-semibold">{percent(f.p_away)}</b> <span className="text-soft">Visitante</span></span>
          </p>
        </div>
      </div>
    </Link>
  );
}

/** Con foto con licencia, la muestra. Si no, una silueta con la camiseta del club. */
function Figure({ team, name, playerImageUrl, right = false }: { team: string; name?: string; playerImageUrl?: string; right?: boolean }) {
  const { body, second, sleeve, pattern, code } = kitOf(team);
  const id = `hero-${code}`;
  const fade = { maskImage: "linear-gradient(180deg, #000 62%, transparent 98%)" };
  return (
    <div className={`absolute bottom-0 hidden h-full w-[210px] sm:block ${right ? "right-0" : "left-0"}`}>
      {playerImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={playerImageUrl} alt={name ?? ""} className="h-full w-full object-cover object-top" style={fade} />
      ) : (
        <svg viewBox="0 0 210 188" className="h-full w-full" aria-hidden style={fade}>
          <defs>
            <clipPath id={id}><path d="M66 90 88 80h34l22 10 10 98H56Z" /></clipPath>
            <linearGradient id={`${id}-l`} x1={right ? 1 : 0} x2={right ? 0 : 1}><stop offset="0" stopColor="#060913" stopOpacity=".55" /><stop offset=".6" stopColor="#060913" stopOpacity="0" /></linearGradient>
          </defs>
          <g transform={right ? "translate(210 0) scale(-1 1)" : undefined}>
            <path d="M66 90C44 96 34 112 26 150l-8 38h30l18-52Z M144 90c22 6 32 22 40 60l8 38h-30l-18-52Z" fill={sleeve} />
            <g clipPath={`url(#${id})`}>
              <rect width="210" height="188" fill={body} />
              {pattern === "stripes" && [66, 95, 124, 153].map((x) => <rect key={x} x={x - 7} width="14" height="188" fill={second} />)}
              {pattern === "halves" && <rect x="105" width="105" height="188" fill={second} />}
            </g>
            {/* Cabeza de perfil, mirando al centro. */}
            <path d="M90 64h28v18c-6 9-22 9-28 0Z" fill="#1b2747" />
            <path d="M84 40c0-18 12-28 27-27 14 1 21 11 21 23l5 10-6 3v8c0 7-5 9-12 8l-7 5c-16 0-28-12-28-30Z" fill="#243256" />
            <path d="M82 44c-4-22 10-36 29-35 13 0 22 8 22 18-10 4-20 2-28 0-4 8-6 14-10 20Z" fill="#131c33" />
            <path d="M88 80q17 16 34 0l3 2q-20 20-40 0Z" fill={pattern === "plain" ? second : "#ffffff"} />
          </g>
          <rect width="210" height="188" fill={`url(#${id}-l)`} />
        </svg>
      )}
      {name && <span className={`absolute bottom-2 text-xs font-medium text-text/90 ${right ? "right-4" : "left-4"}`}>{surname(name)}</span>}
    </div>
  );
}
