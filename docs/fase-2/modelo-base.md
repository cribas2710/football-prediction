# Fase 2: referencia ingenua, Elo y Poisson

Fecha: 22-dic-2026. Estado: los tres modelos evaluados y registrándose en vivo.

**Conclusión: Elo y Poisson superan con claridad a la referencia en 1X2, y entre ellos no hay un ganador demostrado.** En Over 2.5 y BTTS todavía no podemos afirmar que Poisson aporte. Detalle en [Poisson](#poisson).

Elo reemplaza a la referencia ingenua: en validación baja el Log-Loss de 1.0645 a **0.9653**, y el intervalo del 95% de la mejora (0.0801 a 0.1184) no incluye el 0. Es la regla que fijamos antes de ver los datos.

Esto **no** dice que Elo gane a las casas de apuestas. No tenemos cuotas históricas, así que esa comparación solo podrá hacerse en vivo.

## Referencia y Elo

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

En general, sí. La mayor duda es el visitante en partidos igualados, que gana algo más de lo previsto. Con 298 casos puede ser azar; con Poisson la diferencia es menor (38.2% frente a 35.0%).

### Partidos sin público

Entre junio de 2020 y mayo de 2021 el local ganó el 39.6% de 472 partidos, cuando Elo preveía el 45.6%. Su Log-Loss sube a 1.0192. Es un recordatorio de que el modelo falla cuando cambia algo que no conoce.

## Poisson

**Idea.** Cada equipo tiene un ataque y una defensa. Con ellos y la localía se calculan los goles esperados de cada lado, y de ahí una **matriz** con la probabilidad de cada marcador. 1X2, Over/Under y BTTS se suman desde esa misma matriz, así que nunca se contradicen.

| Parámetro | Valor | Qué controla |
|---|---|---|
| `half_life` | 270 días | Un partido de hace 270 días pesa la mitad que uno de hoy |
| `ridge` | 1 | Cuánto se acerca a la media un equipo con pocos datos |
| `gap` | 0.6 | Distancia inicial entre Premier y Championship |

Hubo dos búsquedas, ambas solo con desarrollo. En la primera los mejores valores quedaron en el borde, así que la segunda amplió el rango. Dos valores siguen en el borde, pero la ganancia ya era mínima. `--tune` repite la segunda.

### Resultados en validación (1,520 partidos)

| Mercado | Referencia | Elo | Poisson | Mejora de Poisson sobre la referencia (95%) | ¿Demostrada? |
|---|---|---|---|---|---|
| 1X2 | 1.0645 | 0.9653 | **0.9636** | 0.0819 a 0.1203 | Sí |
| Over 2.5 | 0.6865 | — | **0.6756** | −0.0003 a 0.0220 | Casi, pero no |
| BTTS | 0.6902 | — | **0.6871** | −0.0045 a 0.0105 | No |

- **Contra Elo:** la diferencia en 1X2 es de 0.0016 a favor de Poisson, con un intervalo de −0.0034 a 0.0070. Incluye el 0. Según nuestra regla, Poisson **no** sustituye a Elo en 1X2.
- **Over 2.5 y BTTS se quedan cortos:** en validación hubo más goles que en los años anteriores. Poisson preveía 54.4% de Over y ocurrió el 57.0%; en BTTS, 52.7% y 55.1%.
- **Sin público** se adaptó mejor que Elo: 1.0060 frente a 1.0192.

### Qué mostrar en la web (propuesta)

Usar Poisson para todo, aunque no gane a Elo en 1X2: rinde al menos parecido y evita enseñar un 1X2 de un modelo y unos goles de otro que no cuadren. Over 2.5 y BTTS llevarían la etiqueta "en prueba". Se decide en la fase 3; mientras tanto se registran los tres.

## Registro en vivo

- Cada partido recibe una predicción por modelo unas 24 horas antes y otra en la última hora.
- La base pone la hora y rechaza cualquier predicción de un partido ya empezado.
- Nadie puede editar ni borrar una predicción con los permisos normales. Quien administra la base sí podría quitar el bloqueo; por eso la fase 4 añadirá la huella diaria en Git.
- Cambiar los parámetros obliga a crear una versión nueva del modelo.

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
5. **¿Qué no puede hacer Elo?** No da marcadores, así que no sirve para Over/Under ni BTTS. Para eso está Poisson.
6. **¿Por qué no dices que Poisson es mejor que Elo?** Porque el intervalo de la diferencia incluye el 0. Con estos datos, la ventaja puede ser azar.
7. **¿Qué supone Poisson que no es cierto del todo?** Que los goles de ambos equipos son independientes. Dixon-Coles, en la fase 5B, corrige los marcadores bajos.

## Modelo en prueba: Poisson con xG (22-dic-2026)

Aprende de una mezcla de goles (30%) y xG (70%), y olvida más rápido: un partido pierde la mitad de su peso cada 180 días. El xG se ajusta a la escala de los goles solo con partidos anteriores.

Se probaron 8 combinaciones. La elegida es la mejor de 2021-22 y 2022-23; estos son los resultados en 2023-24 y 2024-25 (760 partidos, menos es mejor):

| Mercado | Poisson | Con xG | Diferencia (95%) |
|---|---|---|---|
| 1X2 | 0.9578 | 0.9538 | -0.0039 (-0.0111 a 0.0032) |
| Over 2.5 | 0.6756 | 0.6694 | -0.0062 (-0.0144 a 0.0016) |
| BTTS | 0.6849 | 0.6806 | -0.0043 (-0.0088 a 0.0002) |

- **Aún no está demostrado:** mejora en los tres mercados, pero los tres intervalos incluyen el 0.
- Esas temporadas ya se habían usado para evaluar los modelos anteriores, así que no son una prueba nueva. La prueba nueva es el registro en vivo.
- 2025-26 no se usó para elegir ni para medir. En vivo sí entra como historia, igual que en los demás modelos.
- Si falta el xG de un partido, el modelo aprende solo de sus goles.
