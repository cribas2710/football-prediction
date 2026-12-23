/**
 * Unico lugar que dice que datos son simulados.
 * Al conectar una fuente real, cambia su `isSimulated` a false: los avisos desaparecen solos.
 */
export const DATA_SOURCE_STATUS = {
  // Equipos, reales: PitchAPI, partido a partido
  xg: { isSimulated: false },
  xga: { isSimulated: false },
  psxg: { isSimulated: false },
  ppda: { isSimulated: false },
  fieldTilt: { isSimulated: false },
  possession: { isSimulated: false },
  progressivePasses: { isSimulated: false },
  playStyle: { isSimulated: false },
  // Equipos, reales: salen de los marcadores y de nuestro modelo
  xpts: { isSimulated: false },
  cleanSheets: { isSimulated: false },
  over25: { isSimulated: false },
  btts: { isSimulated: false },
  last5: { isSimulated: false },
  // Jugadores, reales: PitchAPI
  playerShots: { isSimulated: false },
  lineups: { isSimulated: false },
  // Partidos
  matchEvents: { isSimulated: true },
} satisfies Record<string, { isSimulated: boolean }>;

export type Metric = keyof typeof DATA_SOURCE_STATUS;

export const anySimulated = (metrics: Metric[]) => metrics.some((m) => DATA_SOURCE_STATUS[m].isSimulated);
export const note = (metrics: Metric[]) => (anySimulated(metrics) ? "Datos simulados" : "");
