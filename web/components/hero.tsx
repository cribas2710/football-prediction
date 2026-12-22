import Link from "next/link";
import { percent } from "@/lib/format";
import { kitOf, shortName } from "@/lib/kits";
import { surname, type Scorer } from "@/lib/players";
import type { Match } from "@/lib/types";
import { Kickoff } from "./clock";
import { Kit } from "./kit";
import { ResultBar } from "./ui";

/** Partido estelar: el estadio, las dos camisetas en grande y las probabilidades en el centro. */
export function Hero({ match, players, photos = [] }: { match: Match; players: [Scorer | undefined, Scorer | undefined]; photos?: (string | undefined)[] }) {
  const f = match.forecast!;
  return (
    <Link href={`/partidos/${match.id}`} className="card group relative block h-[210px] overflow-hidden transition-colors hover:border-active">
      <Stadium colors={[kitOf(match.home.name).body, kitOf(match.away.name).body]} />
      <Figure team={match.home.name} player={players[0]} photo={photos[0]} />
      <Figure team={match.away.name} player={players[1]} photo={photos[1]} right />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#060913] to-transparent" />
      <div className="relative mx-auto flex h-full max-w-[430px] flex-col justify-center gap-3 px-5 sm:w-1/2 sm:px-0">
        <p className="text-center text-xs font-medium tracking-wide whitespace-nowrap text-soft">PARTIDO ESTELAR • {match.season.competition.name}</p>
        <p className="text-center text-xl font-bold whitespace-nowrap sm:text-2xl"><Kickoff iso={match.kickoff_at} precise={match.kickoff_precision === "time"} /></p>
        <p className="flex items-center justify-between gap-2 text-base font-bold whitespace-nowrap sm:text-lg">
          <span className="flex items-center gap-2"><span className="sm:hidden"><Kit team={match.home.name} size={30} /></span>{shortName(match.home.name)}</span>
          <span className="text-sm font-normal text-soft">vs</span>
          <span className="flex items-center gap-2">{shortName(match.away.name)}<span className="sm:hidden"><Kit team={match.away.name} size={30} /></span></span>
        </p>
        <div>
          <ResultBar className="h-2.5" parts={[[f.p_home, "bg-home"], [f.p_draw, "bg-draw"], [f.p_away, "bg-away"]]} />
          <p className="mt-2 flex justify-between text-sm">
            <span className="text-home"><b className="font-bold">{percent(f.p_home)}</b> Local</span>
            <span className="text-soft"><b className="font-bold text-text">{percent(f.p_draw)}</b> Empate</span>
            <span className="text-away"><b className="font-bold">{percent(f.p_away)}</b> Visitante</span>
          </p>
        </div>
      </div>
    </Link>
  );
}

/** Con foto con licencia, la muestra. Si no, la camiseta del club en grande. */
function Figure({ team, player, photo, right = false }: { team: string; player?: Scorer; photo?: string; right?: boolean }) {
  const fade = { maskImage: `linear-gradient(to ${right ? "left" : "right"}, #000 60%, transparent)` };
  return (
    <div className={`absolute inset-y-0 hidden w-[24%] max-w-[236px] sm:block ${right ? "right-0" : "left-0"}`}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={player?.name ?? ""} className="h-full w-full object-cover object-top" style={fade} />
      ) : (
        <span className={`absolute top-3 w-full drop-shadow-[0_12px_24px_rgb(0_0_0/0.6)] transition-transform duration-300 group-hover:scale-[1.03] [&>svg]:h-auto [&>svg]:w-full ${right ? "right-1 rotate-[-7deg]" : "left-1 rotate-[7deg]"}`}><Kit team={team} size={236} /></span>
      )}
      {player && (
        <span className={`absolute bottom-3 z-10 text-[13px] leading-tight [text-shadow:0_1px_6px_#000] ${right ? "right-4 text-right" : "left-4"}`}>
          <b className="block font-semibold">{surname(player.name)}</b><span className="text-soft">{player.goals} goles</span>
        </span>
      )}
    </div>
  );
}

/** Fondo dibujado: gradas, focos y cesped, con la luz de cada club a su lado. */
function Stadium({ colors }: { colors: [string, string] }) {
  const lamp = (x: number) => (
    <g key={x} transform={`translate(${x} 16)`}>
      <path d="M0 0-70 190H70Z" fill="url(#st-beam)" />
      {[-15, -5, 5, 15].flatMap((dx) => [0, 7].map((dy) => <circle key={`${dx}${dy}`} cx={dx} cy={dy} r="2.4" fill="#eaf2ff" />))}
      <ellipse rx="46" ry="22" cy="3" fill="url(#st-glow)" />
    </g>
  );
  return (
    <svg aria-hidden viewBox="0 0 860 210" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      <defs>
        <linearGradient id="st-sky" x2="0" y2="1"><stop stopColor="#0b1730" /><stop offset="1" stopColor="#0a1020" /></linearGradient>
        <linearGradient id="st-beam" x2="0" y2="1"><stop stopColor="#a9c7ff" stopOpacity=".2" /><stop offset="1" stopColor="#a9c7ff" stopOpacity="0" /></linearGradient>
        <radialGradient id="st-glow"><stop stopColor="#dbe8ff" stopOpacity=".7" /><stop offset="1" stopColor="#7ea8ff" stopOpacity="0" /></radialGradient>
        <linearGradient id="st-grass" x2="0" y2="1"><stop stopColor="#14503f" stopOpacity=".75" /><stop offset="1" stopColor="#0a1f22" stopOpacity=".9" /></linearGradient>
        <pattern id="st-crowd" width="14" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#8fa9d8" opacity=".28" /><circle cx="10" cy="7" r="1.3" fill="#cbd9f5" opacity=".18" /></pattern>
        <radialGradient id="st-h" cx="0" cy=".6" r=".45"><stop stopColor={colors[0]} stopOpacity=".5" /><stop offset="1" stopColor={colors[0]} stopOpacity="0" /></radialGradient>
        <radialGradient id="st-a" cx="1" cy=".6" r=".45"><stop stopColor={colors[1]} stopOpacity=".5" /><stop offset="1" stopColor={colors[1]} stopOpacity="0" /></radialGradient>
        <radialGradient id="st-mid"><stop stopColor="#060913" stopOpacity=".82" /><stop offset=".6" stopColor="#060913" stopOpacity=".6" /><stop offset="1" stopColor="#060913" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="860" height="210" fill="url(#st-sky)" />
      <path d="M0 48Q430 92 860 48V156H0Z" fill="#121d38" /><path d="M0 48Q430 92 860 48V156H0Z" fill="url(#st-crowd)" />
      <path d="M0 48Q430 92 860 48M0 100Q430 128 860 100" fill="none" stroke="#6e91ff" strokeOpacity=".3" />
      <path d="M0 152Q430 164 860 152V210H0Z" fill="url(#st-grass)" />
      {[110, 300, 560, 750].map(lamp)}
      <rect width="860" height="210" fill="url(#st-h)" /><rect width="860" height="210" fill="url(#st-a)" />
      <ellipse cx="430" cy="110" rx="330" ry="150" fill="url(#st-mid)" />
    </svg>
  );
}
