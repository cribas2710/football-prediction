import "server-only";
import data from "@/data/players.json";
import credits from "@/data/photos.json";
import profiles from "@/data/profiles.json";
import { getPlayerStats } from "./data.ts";
import { lineup } from "./lineup.ts";
import { photoSrc, type Photo } from "./photos.ts";
import { playerRows, teamGoals, type PlayerRow, type Profile, type Scorer, type SquadPlayer } from "./players.ts";
import type { Match } from "./types.ts";

type Credit = { name: string; author: string; license: string; license_url: string | null; source: string; ratio: number; focus?: number[] };
/** Lo genera `futbol photos`. El encuadre (`focus`) se anota a mano; sin el, la foto no se usa. */
const photos = credits as Record<string, Credit>;
export const photoCredits = Object.entries(photos).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.name.localeCompare(b.name, "es"));
const photoOf = (id: number): Photo | undefined => {
  const p = photos[id];
  return p?.focus && { src: photoSrc(id, p.source), ratio: p.ratio, focus: p.focus as Photo["focus"] };
};

/** Lo genera `futbol players` a partir de football-data.org. */
const raw = data as { updated: string; scorers: Scorer[]; squads: Record<string, SquadPlayer[]> };
const file = { ...raw, scorers: raw.scorers.map((s) => ({ ...s, photo: photoOf(s.id) })) };

/** Todos los jugadores con minutos esta temporada, del mas goleador al menos. */
export async function getPlayers(season: Match[]): Promise<{ players: PlayerRow[]; through: string | null }> {
  const stats = season.length ? await getPlayerStats(season[0].season.label) : [];
  const through = stats[0]?.through.slice(0, 10) ?? null;
  const extra = (id: number) => ({ photo: photoOf(id), profile: (profiles as Record<string, Profile>)[id] });
  return { players: playerRows(stats, teamGoals(season, through ?? ""), extra), through };
}
export const TOP_SCORERS = 50;
/** Nulo si no tenemos la plantilla del equipo. */
export const getLineup = (team: string) => (file.squads[team]?.length >= 11 ? lineup(team, file.squads[team], file.scorers) : null);
