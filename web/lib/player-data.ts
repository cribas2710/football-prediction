import "server-only";
import data from "@/data/players.json";
import credits from "@/data/photos.json";
import { lineup } from "./lineup.ts";
import type { Photo } from "./photos.ts";
import { playerRows, teamGoals, type Scorer, type SquadPlayer } from "./players.ts";
import type { Match } from "./types.ts";

type Credit = { name: string; author: string; license: string; license_url: string | null; source: string; ratio: number; focus?: number[] };
/** Lo genera `futbol photos`. El encuadre (`focus`) se anota a mano; sin el, la foto no se usa. */
const photos = credits as Record<string, Credit>;
export const photoCredits = Object.entries(photos).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.name.localeCompare(b.name, "es"));
const photoOf = (id: number): Photo | undefined => {
  const p = photos[id];
  return p?.focus && { src: `/players/${id}.jpg`, ratio: p.ratio, focus: p.focus as Photo["focus"] };
};

/** Lo genera `futbol players` a partir de football-data.org. */
const raw = data as { updated: string; scorers: Scorer[]; squads: Record<string, SquadPlayer[]> };
const file = { ...raw, scorers: raw.scorers.map((s) => ({ ...s, photo: photoOf(s.id) })) };

export const playersUpdated = file.updated;
export const getPlayers = (season: Match[]) => playerRows(file.scorers, teamGoals(season, file.updated));
export const topScorer = (team: string) => file.scorers.filter((s) => s.team === team).sort((a, b) => b.goals - a.goals)[0];
/** Nulo si no tenemos la plantilla del equipo. */
export const getLineup = (team: string) => (file.squads[team]?.length >= 11 ? lineup(team, file.squads[team], file.scorers) : null);
