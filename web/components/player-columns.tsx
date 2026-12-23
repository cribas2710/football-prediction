import { decimal, percent } from "@/lib/format";
import type { PlayerRow } from "@/lib/players";
import type { Column } from "@/lib/sorting";

export type PlayerColumn = Column<PlayerRow> & { name: string; help: string; show: (p: PlayerRow) => string };

const column = (key: string, label: string, name: string, help: string, value: PlayerColumn["value"], format: (n: number) => string = String): PlayerColumn =>
  ({ key, label, name, help, value, show: (p) => { const n = value(p); return n === null ? "–" : format(n); } });
const [tenth, hundredth] = [(n: number) => decimal(n), (n: number) => decimal(n, 2)];

/** Unico lugar con las estadisticas de jugador: la tabla de la portada y la lista de Jugadores salen de aqui. */
export const PLAYER_COLUMNS = {
  goals: column("goals", "Goles", "Goles", "Goles en la Premier League esta temporada.", (p) => p.goals),
  xg: column("xg", "xG", "Goles esperados", "Goles que merecía según la calidad de sus tiros. Si marca más, está fino; si marca menos, le falta acierto.", (p) => p.xg, tenth),
  assists: column("assists", "Asist.", "Asistencias", "Pases de gol.", (p) => p.assists),
  xa: column("xa", "xA", "Asistencias esperadas", "Asistencias que merecía según sus pases. Puede quedarse algo corta: a la fuente le falta algún partido.", (p) => p.xa, tenth),
  involvement: column("involvement", "G+A", "Goles más asistencias", "Goles en los que participó directamente.", (p) => p.involvement),
  played: column("played", "PJ", "Partidos jugados", "Partidos con al menos un minuto.", (p) => p.played),
  minutes: column("minutes", "Min.", "Minutos jugados", "Minutos en la Premier League esta temporada.", (p) => p.minutes),
  goals90: column("goals90", "G/90", "Goles por 90 minutos", "Permite comparar a titulares y suplentes. Con pocos minutos es poco fiable.", (p) => p.goals90, hundredth),
  involvement90: column("involvement90", "G+A/90", "Goles y asistencias por 90 minutos", "Con pocos minutos es poco fiable.", (p) => p.involvement90, hundredth),
  shots: column("shots", "Tiros", "Tiros", "Todos sus tiros, también los bloqueados.", (p) => p.shots),
  onTarget: column("onTarget", "Puerta", "Tiros a puerta", "Tiros que fueron gol o paró el portero.", (p) => p.onTarget),
  chances: column("chances", "Ocas.", "Ocasiones creadas", "Pases que acabaron en tiro de un compañero.", (p) => p.chances),
  share: column("share", "% eq.", "Parte de los goles de su equipo", "Porcentaje de los goles del equipo que marcó él.", (p) => p.share, percent),
  penalties: column("penalties", "Pen.", "Goles de penal", "Ya cuentan en el total.", (p) => p.penalties),
  clubRank: { ...column("clubRank", "Club", "Puesto entre los goleadores de su club", "Con los mismos goles comparten puesto.", (p) => p.clubRank, (n) => `${n}.º`), lowerIsBetter: true },
} satisfies Record<string, PlayerColumn>;
