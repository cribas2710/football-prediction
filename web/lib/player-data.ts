import "server-only";
import data from "@/data/players.json";
import { lineup } from "./lineup.ts";
import { playerRows, type Scorer, type SquadPlayer } from "./players.ts";

/** Lo genera `futbol players` a partir de football-data.org. */
const file = data as { updated: string; scorers: Scorer[]; squads: Record<string, SquadPlayer[]> };

export const playersUpdated = file.updated;
export const getPlayers = () => playerRows(file.scorers);
export const topScorer = (team: string) => file.scorers.filter((s) => s.team === team).sort((a, b) => b.goals - a.goals)[0];
/** Nulo si no tenemos la plantilla del equipo. */
export const getLineup = (team: string) => (file.squads[team]?.length >= 11 ? lineup(team, file.squads[team], file.scorers) : null);
