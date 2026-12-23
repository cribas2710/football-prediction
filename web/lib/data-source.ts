/**
 * Unico lugar que dice que datos son simulados.
 * Al conectar una fuente real, cambia su `isSimulated` a false: los avisos desaparecen solos.
 */
export const DATA_SOURCE_STATUS = {
  // Equipos, por simular
  xg: { isSimulated: true },
  xga: { isSimulated: true },
  psxg: { isSimulated: true },
  ppda: { isSimulated: true },
  fieldTilt: { isSimulated: true },
  possession: { isSimulated: true },
  progressivePasses: { isSimulated: true },
  playStyle: { isSimulated: true },
  // Equipos, reales: salen de los marcadores y de nuestro modelo
  xpts: { isSimulated: false },
  cleanSheets: { isSimulated: false },
  over25: { isSimulated: false },
  btts: { isSimulated: false },
  last5: { isSimulated: false },
  // Jugadores
  playerGoals: { isSimulated: false },
  playerXg: { isSimulated: true },
  playerShots: { isSimulated: true },
  lineups: { isSimulated: true },
  // Partidos
  odds: { isSimulated: true },
  matchEvents: { isSimulated: true },
} satisfies Record<string, { isSimulated: boolean }>;

export type Metric = keyof typeof DATA_SOURCE_STATUS;

export const anySimulated = (metrics: Metric[]) => metrics.some((m) => DATA_SOURCE_STATUS[m].isSimulated);
export const note = (metrics: Metric[]) => (anySimulated(metrics) ? "Datos simulados" : "");
