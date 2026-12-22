# Parte 0B: diseño técnico

Fecha: 21-dic-2026. Estado: **aprobada por el dueño el 21-dic-2026**. Solo diseño: no hay código. No es asesoría legal.

**Recomendación:** pipeline en Python con GitHub Actions, PostgreSQL en Supabase y web en Next.js, por $0 al mes en las fases 1-4. Las probabilidades por jugador entran en el diseño desde ahora y se construyen en una **fase 5A, justo después de la operación en vivo**, porque dependen de conseguir datos con permiso de uso.

**Etiquetas:** `V` = VERIFICADO (fuente abierta el 21-dic-2026), `E` = ESTIMADO o criterio mío, `PV` = POR VERIFICAR.

---

## 1. Probabilidades por jugador

### 1.1 Qué verá el usuario

Ejemplo **inventado**, solo para mostrar el formato:

| Jugador X, si es titular | 1 o más | 2 o más | 3 o más |
|---|---|---|---|
| Tiros | 89% | 65% | 38% |
| Regates completados | 78% | 44% | 19% |

Cada probabilidad lleva su cuota justa, los minutos de la muestra y la frase "si es titular". Sin esa condición, el número engaña: un suplente que juega 20 minutos remata mucho menos.

### 1.2 Qué estadísticas, y en qué orden

| Orden | Estadística | Motivo |
|---|---|---|
| 1 | Tiros | Frecuentes, y se pueden comparar con cuotas |
| 1 | Tiros a puerta | Igual, con menos frecuencia |
| 2 | Regates completados | Lo que pediste; sin cuotas con que compararlo en The Odds API |
| 2 | Gol en cualquier momento | Muy buscado; debe cuadrar con el modelo de goles |
| 3 | Entradas, faltas, pases clave, tarjetas | Mismo diseño, se añaden de una en una |

Cada estadística se publica solo si su modelo supera a una referencia sencilla (ver 6.6).

### 1.3 El problema: los datos

openfootball no trae tiros ni regates, y el plan gratuito de football-data.org tampoco. Esto es lo que encontré:

| Fuente | ¿Tiene tiros y regates por jugador? | Condiciones | Conclusión |
|---|---|---|---|
| **API-Football** | Sí: `shots.total`, `shots.on`, `dribbles.attempts`, `dribbles.success`. Los vi en una respuesta de ejemplo publicada por un tercero | Pro $19/mes. Su web me devuelve 403: temporadas, cobertura y términos PV | **Candidata principal**, tras respuesta escrita |
| **Sportmonks** | Sí (V): [tipos](https://docs.sportmonks.com/v3/definitions/types/statistics/player-statistics.md) 42 `SHOTS_TOTAL`, 86 `SHOTS_ON_TARGET`, 108 `DRIBBLE_ATTEMPTS`, 109 `SUCCESSFUL_DRIBBLES` | Desde €29/mes, sobre tu tope de $25. [Sus términos](https://www.sportmonks.com/terms-of-service/) **prohíben guardar o publicar datos sin permiso escrito** (V) | Alternativa, solo con ese permiso |
| **StatsBomb Open Data** | Se pueden contar desde los eventos. Solo hay Premier 2003/04 y 2015/16 (V) | Prohíbe el uso comercial de los datos **y de los análisis derivados**; exige su logo (V, `LICENSE.pdf`) | Solo para practicar |
| **Datos de FPL (vaastav)** | No: trae minutos, goles y xG, sin tiros ni regates (V, 2024-25) | El código es MIT; los datos son de la Premier League | Descartada |

**Consecuencia:** no puedo prometer esta función con $0 al mes. Lo mínimo previsto son **$19 al mes** mientras esté activa, dentro de tu tope y con tu aprobación previa.

**Cómo gastar lo menos posible (E):**

1. Preguntar por escrito a API-Football antes de pagar. Es gratis.
2. Con el plan gratuito, revisar 10 partidos: ¿vienen los campos llenos? No es seguro que ese plan incluya la temporada actual.
3. Si todo cuadra, contratar **un mes**. La historia cuesta 1 consulta por partido: 5 temporadas × 380 = 1,900 de las 7,500 diarias, o sea un solo día.
4. Decidir si se renueva según el consumo semanal. Una jornada necesita unas 10 consultas de estadísticas y 10 o más de alineaciones: cabría en las 100 diarias gratuitas *si* ese plan cubre la temporada actual.

### 1.4 Preguntas para API-Football

Añádelas al correo de la sección 5.4 de la 0A:

> 7. May we compute and publicly display probabilities for individual players (for example, "2+ shots"), derived from your player statistics?
> 8. For which Premier League seasons do you provide per-player shots, shots on target, dribble attempts and successful dribbles?
> 9. If a player statistic is `null`, does it mean zero or not recorded?

La 9 importa mucho: en el ejemplo que vi aparecen tanto `0` como `null`. Confundirlos sesgaría el modelo.

---

## 2. Arquitectura

**Qué problema resuelve.** Los datos llegan de varias fuentes, con nombres y horarios distintos. Hace falta un sistema que los guarde, los limpie, calcule probabilidades antes de cada partido y las muestre. Como un partido no cambia cada segundo, basta con calcular **por lotes**: una tarea programada escribe resultados en la base y la web solo los lee. Así no hay un servidor de Python encendido todo el día.

```mermaid
flowchart LR
  OF[openfootball: historia] --> ING
  FD[football-data.org: presente] --> ING
  OA[The Odds API: cuotas] --> ING
  AF[API-Football: jugadores, fase 5A] -.-> ING
  subgraph GHA[GitHub Actions con Python]
    ING[Ingesta] --> VAL[Validación y equivalencias]
    VAL --> FEA[Variables]
    FEA --> MOD[Modelos]
    MOD --> EVA[Evaluación tras el partido]
  end
  subgraph SB[Supabase]
    RAW[(Archivos crudos privados)]
    INT[(Esquema internal)]
    PUB[(Esquema public con RLS)]
  end
  ING --> RAW
  VAL --> INT
  MOD --> PUB
  EVA --> PUB
  PUB --> WEB[Next.js en Vercel]
  MOD --> HASH[Huella diaria en Git]
```

### 2.1 Justificación del stack

| Pieza | Elección | Motivo | Límite que hay que vigilar |
|---|---|---|---|
| Pipeline y modelos | Python, tareas en GitHub Actions | Gratis en repositorio público y visible para reclutadores | Las tareas pueden retrasarse o perderse (V, ver 5.2) |
| Base de datos | Supabase | Ya lo has usado; incluye RLS y almacenamiento | [500 MB y pausa tras 1 semana inactivo](https://supabase.com/pricing.md) (V). El pipeline diario evita la inactividad |
| Web | Next.js, TypeScript, Tailwind | Decisión 9 | El plan gratis de Vercel es solo no comercial |
| Gráficos | **Recharts** | Es la más sencilla con React. La matriz de marcadores será una tabla HTML, sin librería | Si algún gráfico no cabe, evaluar ECharts |
| Archivos crudos | Almacenamiento privado de Supabase | Permite reprocesar sin gastar consultas | 1 GB gratis (buscador) |

**No se usa todavía:** FastAPI, Redis, colas ni microservicios. No hay un problema medido que los pida.

### 2.2 Reglas de los repositorios y las claves

- El código es público; **los datos con licencia nunca van a Git**. Solo openfootball (CC0) podría ir.
- Las claves viven en `.env` local y en los secretos de GitHub y Vercel.
- `service_role` (la clave que salta los permisos) solo la usa el pipeline. La web usa la clave pública.
- Copia de seguridad semanal cifrada y una prueba de restauración antes de cerrar la fase 4.

### 2.3 Espacio previsto (E)

| Tabla | Filas por temporada | Tamaño aproximado |
|---|---|---|
| Partidos y predicciones de partido | Menos de 10,000 | Menos de 5 MB |
| Cuotas (20 casas, 7 precios, 2 capturas) | 106,000 | 20 MB |
| Estadísticas de jugador (30 por partido) | 11,400 | 3 MB |
| Predicciones de jugador (36 × 5 estadísticas × 2 horarios) | 137,000 | 40 MB |

Cabe en 500 MB durante varias temporadas de una liga. Añadir ligas obliga a recalcular.

---

## 3. Esquema de base de datos

**Qué problema resuelve.** Una tabla única repetiría nombres y permitiría contradicciones. Aquí cada hecho vive en un solo lugar y las tablas se conectan con claves. Hay dos esquemas (carpetas de tablas): `internal`, invisible desde la web, y `public`, que se puede leer con permisos por fila (**RLS**).

**Convenciones:** clave primaria `id` salvo que se indique otra; fechas en UTC (`timestamptz`); dato ausente = `NULL`, nunca 0; todas las migraciones versionadas en `/db/migrations`.

```mermaid
erDiagram
  competitions ||--o{ seasons : tiene
  seasons ||--o{ matches : incluye
  teams ||--o{ matches : juega
  teams ||--o{ squad_memberships : ficha
  players ||--o{ squad_memberships : pertenece
  matches ||--o{ player_match_stats : registra
  players ||--o{ player_match_stats : produce
  matches ||--o{ odds_snapshots : cotiza
  model_versions ||--o{ match_predictions : genera
  matches ||--o{ match_predictions : recibe
  model_versions ||--o{ player_predictions : genera
  matches ||--o{ player_predictions : recibe
  players ||--o{ player_predictions : recibe
```

### 3.1 Datos deportivos

| Tabla | Esquema | Columnas principales | Restricciones e índices | Fase |
|---|---|---|---|---|
| `competitions` | public | `code`, `name`, `country`, `tier` | `code` único | 1 |
| `seasons` | public | `competition_id`, `label`, `starts_on`, `ends_on` | Único (`competition_id`, `label`) | 1 |
| `teams` | public | `name`, `short_name`, `country` | `name` único | 1 |
| `matches` | public | `season_id`, `matchday`, `home_team_id`, `away_team_id`, `kickoff_at`, `kickoff_precision` (día u hora), `status`, `home_goals`, `away_goals`, `home_goals_ht`, `away_goals_ht`, `result_available_at` | Único (`season_id`, `home_team_id`, `away_team_id`); local ≠ visitante; goles ≥ 0; `finished` exige marcador; índice por `kickoff_at` y por equipo | 1 |
| `match_changes` | internal | `match_id`, `field`, `old_value`, `new_value`, `source`, `detected_at` | Solo inserción; guarda aplazamientos y correcciones | 1 |
| `players` | public | `display_name`, `position` | Sin foto ni datos personales innecesarios | 5A |
| `squad_memberships` | public | `player_id`, `team_id`, `valid_from`, `valid_to`, `shirt_number` | Sin periodos solapados por jugador y tipo; permite cesiones y traspasos | 5A |
| `lineups` | internal | `match_id`, `player_id`, `team_id`, `role` (titular, suplente), `position`, `available_at` | Único (`match_id`, `player_id`) | 5A |
| `player_match_stats` | internal | `match_id`, `player_id`, `team_id`, `minutes`, `started`, `shots`, `shots_on_target`, `dribbles_attempted`, `dribbles_completed`, `goals`, `source_id`, `available_at` | Único (`match_id`, `player_id`, `source_id`); completados ≤ intentados; a puerta ≤ tiros; minutos 0-120 | 5A |
| `team_match_stats` | internal | `match_id`, `team_id`, tiros, posesión, corners… | Único (`match_id`, `team_id`, `source_id`) | 5B |
| `player_season_stats` | public | Totales, por 90, percentil, tamaño de cohorte | Se recalcula; nunca se edita a mano. Publicar solo si la licencia lo permite | 6 |

La clave única de `matches` no usa la fecha: así un partido aplazado se actualiza en vez de duplicarse. Sirve para ligas a ida y vuelta; copas y repeticiones necesitarán otra regla.

### 3.2 Fuentes, equivalencias y calidad (`internal`)

| Tabla | Columnas principales | Restricciones | Fase |
|---|---|---|---|
| `sources` | `code`, `license_note`, `attribution_text`, `may_store`, `may_publish` | `code` único. El pipeline se niega a publicar si `may_publish` es falso | 1 |
| `raw_payloads` | `source_id`, `endpoint`, `params`, `storage_path`, `sha256`, `fetched_at` | Único (`source_id`, `endpoint`, `params`, `sha256`) | 1 |
| `team_aliases`, `player_aliases`, `match_aliases` | `source_id`, `external_id`, `external_name`, id interno, `confirmed_by` | Único (`source_id`, `external_id`); en openfootball, que no trae IDs, se usa el nombre | 1 / 5A |
| `alias_review_queue` | Nombre dudoso, candidatos, estado | Los parecidos **nunca** se unen solos | 1 |
| `pipeline_runs` | `job`, `started_at`, `finished_at`, `status`, `rows`, `error` | Índice por `job`, `started_at` | 1 |
| `quality_checks` | `run_id`, `check`, `passed`, `detail` | Un fallo grave impide publicar | 1 |
| `api_usage` | `source_id`, `day`, `requests`, `credits` | Aviso al 80% del límite | 1 |

### 3.3 Cuotas (`internal`)

`odds_snapshots`: `match_id`, `player_id` (vacío en mercados de partido), `bookmaker`, `market`, `line`, `outcome`, `price`, `captured_at`, `source_id`.

- `price > 1`; no se repite la misma casa, mercado, línea, resultado y hora.
- **No se expone:** The Odds API no permite redistribuir. La web solo muestra la probabilidad media del mercado sin margen, que es un valor derivado.
- **Referencia de cierre:** la última captura entre T-60 min y el inicio. Si no existe, el CLV queda en `NULL` y se informa cuántos partidos faltan.

### 3.4 Modelos y predicciones

| Tabla | Esquema | Columnas principales | Restricciones | Fase |
|---|---|---|---|---|
| `model_versions` | public | `name`, `version`, `git_commit`, `params`, `trained_until`, `data_version`, `status` | Único (`name`, `version`) | 2 |
| `match_predictions` | public | `match_id`, `model_version_id`, `cutoff` (T-24h, T-1h), `run_type` (en vivo, backtest), `kickoff_at_prediction`, `created_at`, `p_home`, `p_draw`, `p_away`, `p_over25`, `p_btts`, `score_matrix`, `lambda_home`, `lambda_away` | 1X2 suma 1 (±0.001); probabilidades 0-1; único por partido, modelo, horario, tipo y hora prevista de inicio | 2 |
| `player_predictions` | public | `match_id`, `player_id`, `model_version_id`, `cutoff`, `run_type`, `stat`, `condition` (si es titular, si juega), `expected_minutes`, `expected_value`, `distribution`, `sample_minutes`, `created_at` | La distribución suma 1; único por partido, jugador, modelo, horario, tipo, estadística, condición y hora prevista | 5A |
| `match_evaluations`, `player_evaluations` | public | `prediction_id`, resultado, Log-Loss, Brier, `status` (evaluada, anulada) | Se recalculan si se corrige el dato | 2 / 5A |
| `prediction_digests` | public | `day`, `sha256`, `git_commit` | Un registro por día | 4 |

`distribution` guarda la probabilidad de 0, 1, 2… 10 o más. De ahí sale cualquier línea ("2 o más tiros") sin una fila por línea, y siempre son coherentes entre sí.

### 3.5 Que nadie pueda maquillar el historial

1. En las predicciones en vivo, la base pone la hora y **rechaza** las creadas después del inicio previsto.
2. Un disparador bloquea `UPDATE` y `DELETE` en las tablas de predicciones. Una corrección es una fila nueva.
3. Como tú administras la base y podrías quitar ese bloqueo, cada día se publica en Git la **huella SHA-256** de las predicciones. Si algo cambia después, la huella deja de coincidir.

El punto 3 es una prueba razonable, no absoluta: las fechas de Git también se pueden manipular. Es más sólida si terceros guardan copias.

### 3.6 Usuarios, suscripciones y fantasy

Solo se diseñan; **no se crean hasta las fases 6 y 7**.

| Tabla | Columnas principales | Reglas |
|---|---|---|
| `profiles` | `user_id`, `locale`, `hide_betting_content`, `age_confirmed_at` | Cada usuario ve y edita solo la suya |
| `subscriptions` | `user_id`, `provider`, `status`, `current_period_end` | El usuario solo lee; cambia únicamente por webhook firmado |
| `webhook_events` | `provider`, `event_id`, `payload`, `processed_at` | (`provider`, `event_id`) único: procesar dos veces no tiene efecto |
| `audit_log` | `actor`, `action`, `entity`, `at` | Solo inserción |
| `fantasy_leagues`, `fantasy_members` | `code`, `owner_id`, `user_id` | Código único; se ven solo entre miembros |
| `fantasy_rosters`, `fantasy_picks` | `user_id`, `gameweek_id`, `player_id`, `is_captain`, `locked_at` | Un capitán por equipo; cierre según la hora del servidor |
| `fantasy_transactions` | `user_id`, `amount`, `idempotency_key` | Clave única; saldo nunca negativo |
| `fantasy_scores` | `player_id`, `gameweek_id`, `points`, `rules_version`, `stats_version` | Se recalcula de forma atómica |

### 3.7 Permisos (RLS)

| Tablas | Anónimo | Usuario | Pagado | Pipeline |
|---|---|---|---|---|
| `internal.*` | Nada | Nada | Nada | Todo |
| Datos deportivos y predicciones públicas | Leer | Leer | Leer | Insertar; actualizar solo lo no inmutable |
| Datos premium (fase 6, tablas separadas) | Nada | Nada | Leer con suscripción vigente | Escribir |
| Datos personales | Nada | Solo los suyos | Solo los suyos | Lo mínimo |

- RLS se activa en todas las tablas de `public`; sin política, no se lee nada.
- Las vistas usan `security_invoker`, para que respeten los permisos de quien consulta.
- Pruebas automáticas para anónimo desde la fase 3; gratis, prueba, pagado, vencido y administrador en la fase 6.

---

## 4. Ingesta

**Qué problema resuelve.** Las fuentes fallan, se corrigen y se repiten. La ingesta debe poder ejecutarse dos veces con el mismo resultado (**idempotencia**) y no dar por bueno un dato raro.

1. Descargar con reintentos y espera creciente.
2. Guardar la respuesta cruda y su huella, si la licencia lo permite.
3. Validar el formato, incluidos los 0-0 como `[0,0]` de 2025-26.
4. Resolver equivalencias; lo dudoso va a revisión manual.
5. Insertar o actualizar por clave única y registrar cambios.
6. Ejecutar controles; si uno grave falla, no se publica nada nuevo y la web muestra "datos desactualizados".

| Caso | Regla |
|---|---|
| Aplazado | Cambia `kickoff_at`; las predicciones anteriores se conservan y se hace otra para la fecha nueva |
| Abandonado | No se evalúa hasta que haya resultado oficial |
| Marcador corregido | Se registra en `match_changes` y se recalcula la evaluación, nunca la predicción |
| Jugador que no juega | Su predicción se marca **anulada**, no fallada |
| Condición "si es titular" y entra desde el banco | Anulada; se evalúa la versión "si juega" |
| Dos fuentes no coinciden en un marcador | Se bloquea ese partido y se revisa a mano |

---

## 5. Horarios

### 5.1 Tareas

| Tarea | Frecuencia | Qué hace |
|---|---|---|
| `sync` | Cada día | Calendario, resultados y equivalencias |
| `predict` | Cada 15 min; termina enseguida si no toca nada | Predicciones y cuotas de T-24 h y T-1 h |
| `evaluate` | Cada día | Evalúa partidos terminados |
| `digest` | Cada día | Publica la huella |
| `retrain` | Tras cada jornada | Actualiza parámetros con el mismo método |

### 5.2 Qué pasa si GitHub se retrasa

GitHub avisa de que las tareas programadas [pueden retrasarse o perderse con mucha carga](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), sobre todo al inicio de cada hora. También las desactiva en repositorios públicos tras 60 días sin actividad (V). Por eso no se programa "a las 14:00 en punto":

- **Ventanas:** T-24 h acepta de T-26 h a T-22 h; T-1 h acepta de T-60 min a T-10 min.
- Cada ejecución pregunta a la base qué falta dentro de la ventana. Si una se pierde, la siguiente lo recoge.
- Se usan minutos poco cargados, como 7, 22, 37 y 52.
- Se guarda la hora real. Si se pierde la ventana, el historial dice "sin predicción"; **nunca se rellena después**.
- Si se pierde más del 2% de las ventanas en la fase 4, se añade un disparador externo.

### 5.3 Qué se sabe en cada horario

| Información | T-24 h | T-1 h |
|---|---|---|
| Resultados anteriores | Sí | Sí |
| Cuotas capturadas hasta ese momento | Sí, solo para comparar | Sí, solo para comparar |
| Alineación confirmada | **No** | Sí, si `available_at` es anterior |
| Jugadores | "Si es titular", con minutos estimados | Solo titulares y banquillo confirmados |

---

## 6. Modelos y backtesting

### 6.1 Modelos de partido

| Paso | Modelo | Idea |
|---|---|---|
| 1 | Referencia ingenua | Frecuencias pasadas de la liga: "gana el local el 45%" |
| 2 | Elo | Cada equipo tiene puntos; se actualizan según el resultado y la sorpresa |
| 3 | Poisson | Goles esperados de cada equipo = ataque × defensa rival × localía |
| 4 | Dixon-Coles (fase 5B) | Poisson con corrección en 0-0, 1-0, 0-1 y 1-1, y más peso a lo reciente |
| 5 | Regresión y árboles (fase 5B) | Solo si mejoran fuera de muestra |

- **Dixon-Coles no es un Poisson bivariado:** el primero retoca cuatro marcadores bajos; el segundo añade un componente de goles compartido por ambos equipos.
- 1X2, Over/Under y BTTS salen de la **misma matriz de marcadores**, así que nunca se contradicen.
- Elo no produce una matriz: solo compite en 1X2.
- Los ascendidos empiezan con su nivel en la Championship, ajustado por la diferencia entre ligas medida en ascensos anteriores.

### 6.2 Modelo de jugador

**Qué problema resuelve.** Calcular la probabilidad de que un jugador llegue a cierta cantidad en **este** partido, no repetir su promedio. Tiene tres piezas: su ritmo por 90 minutos, los minutos que jugará y lo que concede el rival.

`esperado = ritmo por 90 ajustado × minutos esperados ÷ 90 × factor del rival × factor de localía`

1. **Ritmo ajustado (shrinkage).** Con pocos minutos, el promedio engaña. Se mezcla con el de su posición, y su propio dato pesa más cuanto más juega.
2. **Minutos.** Se modelan escenarios: titular, suplente o no juega. Es la mayor fuente de error.
3. **Rival.** Cuánto concede frente a la media de la liga, también ajustado.
4. **Distribución.** Poisson como punto de partida; binomial negativa si los datos varían más de lo que Poisson admite.
5. **Regates.** Primero intentos y después tasa de éxito, porque dependen de cosas distintas.
6. **Goles.** Los goles esperados de los jugadores deben sumar los del equipo según la matriz, dejando aparte los autogoles.

**Ejemplo numérico inventado (tiros):**

| Paso | Cálculo | Resultado |
|---|---|---|
| Ritmo observado | 30 tiros en 900 min (10 partidos completos) | 3.00 por 90 |
| Ajuste hacia su posición (1.5 por 90, peso de 10 partidos) | (30 + 15) ÷ (10 + 10) | 2.25 por 90 |
| Rival que concede un 10% más, 80 minutos previstos | 2.25 × 1.10 × 80 ÷ 90 | 2.20 esperados |
| 1 o más | 1 − e^−2.2 | **89%** |
| 2 o más | 1 − e^−2.2 × (1 + 2.2) | **65%** |
| 3 o más | Un término más | **38%** |

El promedio sin ajustar habría exagerado. Si solo jugara 20 minutos, la opción de 2 o más bajaría del 65% al **11%**: por eso la condición de titular siempre es visible.

### 6.3 División de temporadas

| Temporadas | Uso |
|---|---|
| 2010-11 a 2012-13 | Arranque: fijar niveles iniciales |
| 2013-14 a 2020-21 | Desarrollo: elegir parámetros |
| 2021-22 a 2024-25 | Validación: comparar modelos |
| **2025-26** | Prueba final, **una sola vez** |
| 2026-27 | En vivo |

- **Walk-forward:** para cada jornada se entrena solo con lo anterior, se predice y se avanza. Nunca división aleatoria.
- Los partidos sin público (2020-21 y parte de 2019-20) se evalúan aparte, porque cambia la localía.
- Los jugadores tendrán menos temporadas. Se dividirán igual, con la última completa como prueba, cuando sepamos cuáles hay.

### 6.4 Evitar fuga de datos

openfootball no dice cuándo se conoció cada resultado. Regla conservadora: en el histórico, un resultado está disponible **al día siguiente**.

| Prueba automática | Falla si... |
|---|---|
| Corte temporal | Alguna variable tiene `available_at` posterior a la hora de predicción |
| Futuro alterado | Cambiar resultados futuros modifica una predicción pasada |
| Mismo día | Un partido usa resultados de esa misma fecha en el histórico |
| Alineación | Aparece en una predicción de T-24 h |
| Cuotas | Una cuota de cierre entra como variable |
| Preparación | Medias, escalas o calibración usan datos de validación |
| Totales de temporada | Una variable usa el total final en vez del acumulado hasta esa fecha |
| Coherencia | 1X2 no suma 1, u Over 2.5 y BTTS no salen de la matriz |

### 6.5 Evaluación

- **Log-Loss:** castiga mucho estar seguro y equivocarse. Menos es mejor.
- **Brier:** error cuadrático entre probabilidad y resultado.
- **RPS:** para 1X2; tiene en cuenta que fallar por un empate es menos grave que fallar por la derrota.
- **Calibración:** de los casos con 60%, debería cumplirse cerca del 60%.
- **Intervalos** por bootstrap, remuestreando jornadas completas. En jugadores se remuestrean partidos completos, porque los datos de un mismo partido están relacionados.

**Regla para subir de modelo:** el nuevo reemplaza al anterior si mejora el Log-Loss en validación y el intervalo del 95% de la diferencia no incluye 0. Si no, se queda el más simple y se documenta.

**Límite importante:** no tenemos cuotas históricas gratuitas con licencia. El backtest se compara con la referencia ingenua y el modelo anterior; la comparación con el mercado **solo existe en vivo**, desde la primera captura.

### 6.6 Cuándo se publica una estadística de jugador

Criterios iniciales (E), que se revisan con datos reales:

1. Mejora con claridad a la referencia "promedio del jugador por minutos esperados".
2. La calibración es aceptable por tramos y también separada por posición.
3. El jugador tiene al menos 450 minutos de muestra. Con menos se muestra "muestra insuficiente".
4. La fuente cubre al menos el 95% de los partidos.

**Riesgo propio de esta función:** al elegir las probabilidades más llamativas entre cientos de jugadores, aparecen sobre todo los errores del modelo. Por eso no habrá una lista de "mejores jugadores para apostar".

### 6.7 Mercado y CLV

- Probabilidad justa: `(1 ÷ cuota) ÷ suma de (1 ÷ cuota)`. En la fase 5B se compara con Shin.
- `CLV = cuota_tomada × probabilidad_justa_de_cierre − 1`. Es una medida **interna**; en la web se muestra "modelo contra mercado", sin etiqueta +EV.
- En jugadores, The Odds API ofrece `player_shots`, `player_shots_on_target` y goleador para la Premier, [solo de casas de EE. UU.](https://the-odds-api.com/sports-odds-data/betting-markets.html) (V). **No lista regates**, así que ese modelo se juzgará solo por su calibración.
- Capturar dos mercados de jugador costaría hasta 20 créditos por jornada y captura (E). Con los 220 mensuales ya previstos, sigue dentro de los 500.

### 6.8 Operación del modelo

- Se vigila el Log-Loss de los últimos 50 partidos contra lo esperado en validación. Una alerta abre una revisión; no cambia el modelo sola.
- Volver atrás consiste en reactivar la versión anterior en `model_versions`. Las predicciones ya hechas se conservan.
- Backtest y resultados en vivo nunca se mezclan en un mismo gráfico o cifra.

---

## 7. Efecto en las fases

| Fase | Cambio |
|---|---|
| 1-4 | Ninguno. Partidos, historial y operación en vivo, a $0 |
| **5A. Jugadores** (nueva) | Tiros y tiros a puerta; después regates y goleador. Exige licencia por escrito y unos $19/mes |
| 5B. Mejora del modelo | Lo que antes era la fase 5 |
| 6-7 | Sin cambios |

**Por qué no antes:** en las fases 1-4 se construyen la carga, el corte temporal, el registro inalterable y la evaluación que el modelo de jugador reutiliza. Empezar por jugadores obligaría a pagar meses de datos sin tener dónde mostrarlos.

**Lo que sí se adelanta:** el correo a API-Football, para que la respuesta llegue antes de la fase 5A.

---

## 8. Cierre

### Decisiones tomadas (las puedes revertir)

- Cálculo por lotes; sin servidor de Python permanente.
- Dos esquemas: `internal` y `public` con RLS.
- Predicciones inalterables con huella diaria en Git.
- Ventanas de T-24 h y T-1 h en vez de horas exactas.
- Recharts para los gráficos.
- Jugadores en la fase 5A, siempre con la condición "si es titular" o "si juega".

### Por verificar

| Punto | Quién | Cuándo |
|---|---|---|
| Términos, temporadas y cobertura por jugador de API-Football | Tú, por correo y navegador | Antes de la fase 5A; mejor enviarlo ya |
| Significado de `null` en sus estadísticas | API-Football | Antes de entrenar |
| Hora a la que aparecen las alineaciones en la API | Yo | Fase 5A |
| Pérdida real de tareas de GitHub Actions | Yo | Fase 4 |
| Qué permite guardar football-data.org | Tú, por correo | Fase 1 |
| Temporadas de Championship disponibles y su calidad | Yo | Fase 1 |

**Necesita un abogado antes de cobrar:** uso de nombres y estadísticas de jugadores en contenido relacionado con apuestas.

### Qué necesito de ti

1. Tu "aprobado" a la Parte 0B, incluida la fase 5A para jugadores.
2. Enviar el correo a API-Football con las preguntas nuevas. **No he enviado nada.**

No hace falta que apruebes los $19/mes ahora: te lo pediré cuando haya respuesta escrita y una muestra revisada.
