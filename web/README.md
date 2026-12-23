# Web

1. Copia `.env.example` a `.env.local` y pon la URL y la clave **pública** de Supabase.
2. `npm ci` y `npm run dev`. Abre http://localhost:3000.

- `lib/markets.ts`: mercados y simulación a partir de la matriz de marcadores.
- `lib/stats.ts`: tabla, tendencias, aciertos y calibración.
- `lib/data.ts`: lectura de Supabase (se renueva cada 5 minutos).
- `lib/data-source.ts`: qué métricas son reales y cuáles simuladas. Al poner `isSimulated: false` desaparecen sus avisos; antes hay que conectar los datos reales.
- `lib/advanced.ts`: tabla de equipos con métricas reales de PitchAPI. `lib/match-sim.ts`: jugadas simuladas del simulador.
- `data/profiles.json`: edad, altura y país de Wikidata. Se renueva con `.venv/Scripts/futbol profiles`.
- Estadísticas de jugador: tabla `player_stats` de Supabase, que llena `.venv/Scripts/futbol stats` cada día.
- `data/players.json`: goleadores y plantillas reales. Se renueva desde la raíz con `.venv/Scripts/futbol players`.
- `data/photos.json` y `public/players`: fotos con licencia libre y sus créditos. Se renuevan con `.venv/Scripts/futbol photos`; una foto nueva no se muestra hasta anotar su `focus` (centro de la cara y su alto, en partes de la foto).
- `public/logos/leagues/`: logos de las ligas; mira su `LEEME.md`.
- Pruebas: `npm test`.
