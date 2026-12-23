# Plan: jugadores en tarjetas y portada reordenada

**Diseño:** `docs/superpowers/specs/2026-12-22-jugadores-y-portada-design.md`
**Ejecución:** en la misma sesión, con superpowers:executing-plans.
**Reglas:** dato ausente = `null` y se ve "–"; solo estadísticas reales nuevas; textos en español.

## Tarea 1: cálculos (`web/lib`)
- [x] Pruebas en `players.test.ts` y `stats.test.ts`, primero en rojo.
- [x] `playerRows(scorers, teamGoals: Map<string, number>, limit = 50): PlayerRow[]` añade `perGame`, `involvementPerGame`, `share` y `clubRank`.
- [x] `clearest(matches, limit = 5)`: favorito de cada partido programado, de mayor a menor probabilidad. El empate no cuenta.
- [x] `runs(rows)`: `{ winning, unbeaten, winless }`, con rachas de 2 o más partidos.

## Tarea 2: pantalla de Jugadores
- [x] `player-columns.tsx` (datos y ayudas compartidos) y `player-cards.tsx`; la página usa las tarjetas.

## Tarea 3: portada
- [x] `side-panels.tsx` con `Favourites` y `Runs`; gráficas de dos en dos y los dos rankings debajo.

## A vigilar
- Asistencias o penales ausentes: "–", también al ordenar (van al final).
- Equipo sin goles o jugador sin partidos: sin divisiones entre cero.
- Jornada terminada hoy: los favoritos pasan a la siguiente.
- Nombres largos y jugadores sin foto, también en el celular.
- Empates en goles: el orden y el corte en 50 son siempre los mismos.
