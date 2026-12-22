# Fase 2: referencia ingenua y Elo

Fecha: 22-dic-2026. Estado: referencia y Elo terminados; falta Poisson.

**Conclusión: Elo reemplaza a la referencia ingenua.** En validación baja el Log-Loss de 1.0645 a **0.9653**, y el intervalo del 95% de la mejora (0.0801 a 0.1184) no incluye el 0. Es la regla que fijamos antes de ver los datos.

Esto **no** dice que Elo gane a las casas de apuestas. No tenemos cuotas históricas, así que esa comparación solo podrá hacerse en vivo.

## Los dos modelos

**Referencia ingenua.** Da a todos los partidos la frecuencia pasada de la liga, algo como 45% local, 25% empate y 30% visitante. No sabe quién juega. Si un modelo no la supera, no sirve.

**Elo.** Cada equipo tiene puntos. Al ganar se los quita al rival, y más cuanto mayor es la sorpresa. Una curva (logit ordenado) convierte la diferencia de puntos en las tres probabilidades, y se reajusta al empezar cada temporada con los partidos anteriores.

| Parámetro | Valor | Qué controla |
|---|---|---|
| `k` | 15 | Cuánto mueve cada partido |
| `home` | 40 | Puntos extra por jugar en casa |
| `carry` | 0.85 | Cuánto se conserva entre temporadas |
| `gap` | 200 | Distancia inicial entre Premier y Championship |
| `margin` | Sí | Las goleadas mueven más puntos |

Se probaron 270 combinaciones **solo con 2013-14 a 2020-21**. Las cinco mejores difieren en menos de 0.0003, así que el resultado no depende de un ajuste fino.

## Resultados

Predicciones hechas con lo que se sabía 24 horas antes de cada partido. En las tres medidas, menos es mejor.

| Periodo | Modelo | Partidos | Log-Loss | Brier | RPS |
|---|---|---|---|---|---|
| Desarrollo, 2013-14 a 2020-21 | Ingenua | 3,040 | 1.0654 | 0.6442 | 0.2326 |
| | Elo | 3,040 | 0.9718 | 0.5754 | 0.1999 |
| **Validación, 2021-22 a 2024-25** | Ingenua | 1,520 | 1.0645 | 0.6439 | 0.2333 |
| | **Elo** | 1,520 | **0.9653** | **0.5735** | **0.1986** |

- Elo gana en las 12 temporadas, una por una.
- La cifra de desarrollo es algo optimista, porque con ella se eligieron los parámetros. La que vale es la de validación.
- **2025-26 sigue sin usarse.** El programa ni siquiera la carga; se reserva para la prueba final.

### ¿Son fiables sus porcentajes?

En validación, cuando Elo dijo:

| Predicción | Casos | Previsto | Ocurrió |
|---|---|---|---|
| Local, 30-40% | 298 | 35.3% | 34.9% |
| Local, 50-60% | 245 | 54.7% | 55.5% |
| Local, 70-80% | 122 | 74.5% | 70.5% |
| Visitante, 20-30% | 346 | 24.8% | 24.6% |
| Visitante, 30-40% | 298 | 34.8% | 39.6% |

En general, sí. La mayor duda es el visitante en partidos igualados, que gana algo más de lo previsto. Con 298 casos puede ser azar; lo vigilaremos con Poisson.

### Partidos sin público

Entre junio de 2020 y mayo de 2021 el local ganó el 39.6% de 472 partidos, cuando Elo preveía el 45.6%. Su Log-Loss sube a 1.0192. Es un recordatorio de que el modelo falla cuando cambia algo que no conoce.

## Cómo evitamos mirar al futuro

- El modelo recibe solo los nombres de los equipos; no puede ver el marcador.
- Un resultado cuenta desde el día siguiente. Al predecir 24 horas antes, los de la víspera tampoco se usan.
- Una prueba cambia los resultados futuros y comprueba que las predicciones pasadas no se mueven.

## Repetir estas cifras

```
.venv\Scripts\pip install -e ".[model]"
.venv\Scripts\python -m futbol.backtest          # tablas
.venv\Scripts\python -m futbol.backtest --tune   # además, repite la búsqueda
```

No necesita claves: descarga una versión fija de openfootball. Dos ejecuciones dan exactamente lo mismo.

## Preguntas de entrevista

1. **¿Por qué Log-Loss y no porcentaje de aciertos?** Porque entregamos probabilidades. Acertar diciendo 51% no vale lo mismo que diciendo 90%, y el Log-Loss lo distingue.
2. **¿Por qué no mezclar los partidos al azar?** Se entrenaría con partidos posteriores al que se predice. Aquí se avanza en el tiempo, como en el uso real.
3. **¿Por qué remuestrear jornadas y no partidos?** Los partidos de una jornada comparten circunstancias. Tratarlos como independientes podría dar un intervalo demasiado estrecho.
4. **¿Por qué incluir la Championship?** Para saber el nivel de los ascendidos. Sin ella, empezarían todos iguales.
5. **¿Qué no puede hacer Elo?** No da marcadores, así que no sirve para Over/Under ni BTTS. Por eso sigue Poisson.
