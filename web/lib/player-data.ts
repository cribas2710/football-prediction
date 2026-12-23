import "server-only";
import credits from "@/data/photos.json";
import profiles from "@/data/profiles.json";
import { getPlayerLines, getPlayerStats, getSheets } from "./data.ts";
import { lineup, type Lineup } from "./lineup.ts";
import { photoSrc, type Photo } from "./photos.ts";
import { playerRows, teamGoals, type PlayerRow, type Profile } from "./players.ts";
import { lastOf } from "./stats.ts";
import type { Match } from "./types.ts";

type Credit = { name: string; author: string; license: string; license_url: string | null; source: string; ratio: number; focus?: number[] };
/** Lo genera `futbol photos`. El encuadre (`focus`) se anota a mano; sin el, la foto no se usa. */
const photos = credits as Record<string, Credit>;
export const photoCredits = Object.entries(photos).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.name.localeCompare(b.name, "es"));
const photoOf = (id: number): Photo | undefined => {
  const p = photos[id];
  return p?.focus && { src: photoSrc(id, p.source), ratio: p.ratio, focus: p.focus as Photo["focus"] };
};

/** Todos los jugadores con minutos esta temporada, del mas goleador al menos. */
export async function getPlayers(season: Match[]): Promise<{ players: PlayerRow[]; through: string | null }> {
  const stats = season.length ? await getPlayerStats(season[0].season.label) : [];
  const through = stats[0]?.through.slice(0, 10) ?? null;
  const extra = (id: number) => ({ photo: photoOf(id), profile: (profiles as Record<string, Profile>)[id] });
  return { players: playerRows(stats, teamGoals(season, through ?? ""), extra), through };
}
export const TOP_SCORERS = 50;

export type LastXi = Lineup & { from: Match };

/**
 * Alineaciones de los dos equipos: las del partido o, si aun no se jugo, las del ultimo de cada uno.
 * Los totales de cada jugador solo cuentan los partidos anteriores.
 */
export async function getLineups(match: Match, season: Match[]): Promise<[LastXi | null, LastXi | null]> {
  const stats = new Map((await getPlayerStats(match.season.label)).map((s) => [s.player_code, s]));
  const who = (code: number) => {
    const id = stats.get(code)?.football_data_id;
    return { follow: id ?? -code, photo: id ? photoOf(id) : undefined };
  };
  const of = async (team: Match["home"]) => {
    const past = lastOf(season, team.id, match.kickoff_at);
    const all = match.status === "finished" ? [match, ...past] : past;
    const ids = all.map((m) => m.id);
    const [lines, sheets] = await Promise.all([getPlayerLines(team.id, ids), getSheets(team.id, ids)]);
    const from = all.find((m) => sheets.some((s) => s.match_id === m.id));
    // Un partido terminado sin alineacion no debe mostrar la de otro.
    if (!from || (match.status === "finished" && from.id !== match.id)) return null;
    return { ...lineup(team.name, sheets.find((s) => s.match_id === from.id)!, lines, new Set(past.map((m) => m.id)), who), from };
  };
  return Promise.all([of(match.home), of(match.away)]);
}
