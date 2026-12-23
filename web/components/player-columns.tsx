import { note, type Metric } from "@/lib/data-source";
import { decimal, percent } from "@/lib/format";
import type { PlayerRow } from "@/lib/players";
import type { Column } from "@/lib/sorting";

export type PlayerColumn = Column<PlayerRow> & { name: string; help: string; show: (p: PlayerRow) => string };

const tell = (text: string, ...metrics: Metric[]) => [text, note(metrics) && `${note(metrics)}.`].filter(Boolean).join(" ");
const column = (key: string, label: string, name: string, help: string, value: PlayerColumn["value"], format: (n: number) => string = String): PlayerColumn =>
  ({ key, label, name, help, value, show: (p) => { const n = value(p); return n === null ? "–" : format(n); } });
const [tenth, hundredth] = [(n: number) => decimal(n), (n: number) => decimal(n, 2)];

/** Unico lugar con las estadisticas de jugador: la tabla de la portada y las tarjetas salen de aqui. */
export const PLAYER_COLUMNS = {
  goals: column("goals", "Goles", "Goles", "Goles en la Premier League esta temporada.", (p) => p.goals),
  xg: column("xg", "xG", "Goles esperados", tell("Goles que merecía según sus tiros.", "playerXg"), (p) => p.xg, tenth),
  assists: column("assists", "Asist.", "Asistencias", "Pases de gol. “–”: la fuente no da el dato.", (p) => p.assists),
  xa: column("xa", "xA", "Asistencias esperadas", tell("Asistencias que merecía según sus pases.", "playerXg"), (p) => p.xa, tenth),
  involvement: column("involvement", "G+A", "Goles más asistencias", "“–” si faltan las asistencias.", (p) => p.involvement),
  played: column("played", "PJ", "Partidos jugados", "Partidos en los que ha participado.", (p) => p.played),
  perGame: column("perGame", "Goles por partido", "Goles por partido", "Goles entre partidos jugados, sin contar cuántos minutos jugó.", (p) => p.perGame, hundredth),
  involvementPerGame: column("involvementPerGame", "G+A por partido", "Goles y asistencias por partido", "“–” si faltan las asistencias.", (p) => p.involvementPerGame, hundredth),
  share: column("share", "Goles de su equipo", "Parte de los goles de su equipo", "Porcentaje de los goles del equipo que marcó él.", (p) => p.share, percent),
  penalties: column("penalties", "Goles de penal", "Goles de penal", "Ya cuentan en el total. “–”: la fuente no da el dato.", (p) => p.penalties),
  clubRank: { ...column("clubRank", "Goleador del club", "Puesto entre los goleadores de su club", "Con los mismos goles comparten puesto.", (p) => p.clubRank, (n) => `${n}.º`), lowerIsBetter: true },
} satisfies Record<string, PlayerColumn>;
