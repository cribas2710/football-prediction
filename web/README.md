# Web

1. Copia `.env.example` a `.env.local` y pon la URL y la clave **pública** de Supabase.
2. `npm ci` y `npm run dev`. Abre http://localhost:3000.

- `lib/markets.ts`: mercados y simulación a partir de la matriz de marcadores.
- `lib/stats.ts`: tabla, tendencias, aciertos y calibración.
- `lib/data.ts`: lectura de Supabase (se renueva cada 5 minutos).
- Pruebas: `npm test`.
