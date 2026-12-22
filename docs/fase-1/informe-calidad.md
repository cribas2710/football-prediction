# Fase 1: informe de calidad de los datos

Fecha: 22-dic-2026. **Conclusión: los datos sirven para entrenar y evaluar los modelos de partido.** Pasan los 93 controles y no hay contradicciones conocidas entre fuentes.

## Qué tenemos

| Competición | Temporadas | Partidos | Terminados | Empates 0-0 | Fuente |
|---|---|---|---|---|---|
| Premier League | 17 (2010-11 a 2026-27) | 6,460 | 6,240 | 418 | openfootball; 2026-27, football-data.org |
| Championship | 14 | 7,728 | 7,728 | 590 | openfootball |
| **Total** | | **14,188** | **13,968** | **1,008** | |

La base ocupa 16 MB de los 500 gratuitos.

## Qué se comprueba

| Control | Resultado |
|---|---|
| Cada temporada terminada tiene 380 partidos (Premier) o 552 (Championship) | Correcto |
| Cada equipo juega 38 o 46 | Correcto |
| Cada temporada terminada tiene empates 0-0; si faltan, el lector los está perdiendo | Correcto |
| Ningún partido lleva más de 2 días sin resultado | Correcto |
| Las fuentes no se contradicen | Correcto |
| Todos los equipos están identificados | Correcto: 61 clubes; 42 han jugado en la Premier |
| Cargar la historia dos veces no cambia nada | Correcto |

**Contraste independiente:** los 50 marcadores de 2026-27 que tienen las dos fuentes coinciden. Esto no prueba que las temporadas antiguas estén libres de errores, porque para ellas solo hay una fuente.

## Problemas encontrados y qué hicimos

| Problema | Solución |
|---|---|
| Los 0-0 recientes llegan en otro formato | El lector entiende ambos y falla ante uno desconocido |
| Un mismo club aparece con varios nombres | Lista revisada a mano; un nombre nuevo nunca se adivina |
| Faltan marcadores al descanso en los 0-0 | Se deducen: si acabó 0-0, al descanso iba 0-0 |
| Los play-offs vienen mezclados con la liga | Se excluyen |
| La Championship no tiene 2016-17 ni 2017-18 | Los ascendidos de esos años empiezan con la media de los descendidos |
| openfootball no dice cuándo se conoció cada resultado | Se supone que al día siguiente, para no usar el futuro |

## Límites que conviene recordar

- **Bolton-Brentford (2018-19) es el único terminado sin marcador al descanso.** Creo recordar que no llegó a jugarse y se concedió 1-0 al Brentford; falta confirmarlo. Es un partido de 7,728 de Championship y su efecto en Elo es mínimo.
- Las horas de inicio antiguas se interpretan como hora de Londres; no se han contrastado.
- Over/Under 2.5 tenía cuotas en 8 de los 10 próximos partidos, con 3 casas como máximo.
- Falta ver la tarea diaria funcionar sola tres días seguidos.

## Preguntas de entrevista

1. **¿Qué significa que la carga sea idempotente?** Que repetirla deja la base igual. Cada partido se identifica por temporada, local y visitante, así que se actualiza en vez de duplicarse.
2. **¿Por qué la fecha no forma parte de esa identidad?** Porque un aplazamiento la cambia y crearía un segundo partido.
3. **¿Qué pasa si dos fuentes dan marcadores distintos?** Se conserva el primero, se anota la contradicción y el control falla hasta que alguien la revise.
4. **¿Por qué no unir nombres parecidos automáticamente?** Un error uniría a dos clubes sin avisar. Es preferible que la carga se detenga.
5. **¿Cómo proteges las cuotas?** Viven en un esquema sin acceso desde la web, y una prueba comprueba que un visitante anónimo no puede leerlas.
