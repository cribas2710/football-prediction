# Parte 0C: producto, roadmap y plan de la fase 1

Fecha: 21-dic-2026. Estado: **aprobada por el dueño el 22-dic-2026**, con el fantasy confirmado para agosto de 2027 (decisiones 22 y 23). No es asesoría legal.

**Recomendación:** empezar la fase 1 el 28 de diciembre y registrar predicciones en vivo desde febrero. Con 8 horas tuyas por semana, el portafolio (fases 0-4) quedaría listo **hacia mediados de abril de 2027, con $0 al mes**.

**Etiquetas:** `V` = VERIFICADO el 21-dic-2026, `B` = visto solo en un buscador, `E` = ESTIMADO, `PV` = POR VERIFICAR.

---

## 1. Competidores y diferenciador

| Competidor | Qué ofrece | Qué significa para nosotros |
|---|---|---|
| [Opta Analyst](https://theanalyst.com/player-stat-predictions-opta) | Predicciones de partido y **tiros, tiros a puerta y goles esperados por jugador** en la Premier, en inglés (B) | El rival más fuerte: tiene mejores datos |
| [Forebet](https://www.forebet.com/en/what-is-forebet) | Probabilidades 1X2 gratis; una reseña dice que no publica calibración (B) | La transparencia es un hueco real |
| [FootyStats](https://footystats.org/premium) | Estadísticas de más de 1,000 ligas; oferta de £19.99 al mes (V) | No competir en cantidad de ligas |
| [StatsHub](https://statshub.com/es/player-stats) | Tendencias de jugadores para apuestas, con versión en español (B) | El español solo **no** nos diferencia |
| [ClubElo](http://clubelo.com/) | Ranking Elo de clubes europeos (V) | Referencia para contrastar nuestro Elo |

**Conclusión:** no seremos los primeros ni los que más datos tengan. El diferenciador a probar es la combinación de tres cosas:

1. **Probabilidad por línea** ("2 o más tiros: 65%"), no solo un promedio.
2. **Historial verificable**, con los fallos incluidos.
3. **Explicación clara en español** de por qué sale cada número.

Si las entrevistas con usuarios muestran que esto no les importa, habrá que cambiarlo. Es una hipótesis, no un hecho.

---

## 2. Reglas de la fantasy (fase 7)

### 2.1 Formato

| | Equipo semanal (DFS) | Temporada con transferencias |
|---|---|---|
| Esfuerzo | Medio | Alto: precios, traspasos y comodines |
| Retención | Baja: cada semana empieza de cero | Alta |
| Entrar tarde | Fácil | Desmotiva |
| Riesgo legal | Mayor: se parece más a una apuesta | Menor, sin cuota ni premios |

**Recomendación:** temporada con transferencias, dividida en **dos mitades con tabla propia**, para que quien llega en enero también compita.

**Mi objeción:** el Fantasy oficial de la Premier League ya existe y es muy conocido. Otro juego general tendría poco sentido. Solo la construiría si los usuarios piden **ligas privadas con nuestras probabilidades integradas**. Se decide después de la fase 4.

### 2.2 Plantilla

| Regla | Valor |
|---|---|
| Jugadores | 15: 2 porteros, 5 defensas, 5 medios, 3 delanteros |
| Titulares | 11, con 1 portero, mínimo 3 defensas, 2 medios y 1 delantero |
| Presupuesto | 100.0 |
| Máximo por club | 3 |
| Capitán | Puntos × 2; si juega 0 minutos, pasa al vicecapitán |
| Transferencias | 1 gratis por jornada, acumulables hasta 3; cada extra resta 4 puntos |
| Comodín | 1 por mitad: transferencias ilimitadas esa jornada |
| Cierre | 60 minutos antes del primer partido, según el servidor |

### 2.3 Puntuación básica

| Acción | Portero | Defensa | Medio | Delantero |
|---|---|---|---|---|
| Jugar 1-59 min / 60 o más | 1 / 2 | 1 / 2 | 1 / 2 | 1 / 2 |
| Gol | 6 | 6 | 5 | 4 |
| Asistencia | 3 | 3 | 3 | 3 |
| Arco en cero (60 min o más) | 4 | 4 | 1 | 0 |
| Penal atajado | 5 | — | — | — |
| Penal fallado | −2 | −2 | −2 | −2 |
| Amarilla / roja | −1 / −3 | −1 / −3 | −1 / −3 | −1 / −3 |
| Gol en propia puerta | −2 | −2 | −2 | −2 |

Si hay roja, solo cuenta el −3. Los valores siguen lo habitual en estos juegos; antes de lanzar se revisan con una temporada simulada.

**Modo Pro (opcional):** pases clave, intercepciones, xA y goles evitados, solo con datos licenciados.

### 2.4 Ejemplo de puntuación

| Jugador | Partido | Cálculo | Puntos |
|---|---|---|---|
| Medio, **capitán** | 88 min, 1 gol, 1 asistencia, arco en cero, amarilla | (2 + 5 + 3 + 1 − 1) × 2 | **20** |
| Defensa | 90 min, arco en cero | 2 + 4 | **6** |
| Portero | 90 min, 1 gol recibido, 1 penal atajado | 2 + 5 | **7** |
| Delantero | Entra y juega 25 min | 1 | **1** |
| | | **Total** | **34** |

Al día siguiente se retira la asistencia del capitán: (2 + 5 + 1 − 1) × 2 = 14, y el total pasa de 34 a **28**. Queda registrado con la versión anterior y la nueva.

### 2.5 Cambio de precios

Fórmula pública, una vez por jornada:

`cambio = 2 × (compras − ventas) ÷ equipos activos + 0.03 × (media de 3 jornadas − puntos esperados por su precio)`

Se redondea a 0.1, con **tope de ±0.2 por jornada**. Si hay menos de 100 equipos activos, la demanda no cuenta, para que un grupo pequeño no manipule precios.

| Caso, con 1,000 equipos | Demanda | Rendimiento | Suma | Precio |
|---|---|---|---|---|
| 180 compras, 60 ventas; media 7, esperado 5 | 2 × 0.12 = 0.24 | 0.03 × 2 = 0.06 | 0.30, tope 0.2 | 8.0 → **8.2** |
| 20 compras, 50 ventas; media 3, esperado 4 | 2 × −0.03 = −0.06 | 0.03 × −1 = −0.03 | −0.09, redondea a −0.1 | 5.5 → **5.4** |

Al vender se recupera la mitad de la ganancia, redondeada hacia abajo a 0.1: comprado a 8.0 y con precio 8.2, se vende a **8.1**. Las pérdidas se asumen completas.

### 2.6 Casos borde

| Caso | Regla |
|---|---|
| Partido aplazado antes del cierre | El jugador sigue disponible y se avisa que no jugará |
| Aplazado después del cierre | 0 minutos; entra el suplente. El partido puntúa en la jornada en que se juegue |
| Doble jornada | Se suman ambos partidos; el capitán duplica los dos |
| Partido abandonado | No puntúa hasta la decisión oficial |
| Suplentes | Entran por orden si el titular juega 0 minutos y la formación sigue siendo válida |
| Traspaso dentro de la liga | El jugador se mantiene; si se superan 3 por club, no se puede fichar a otro de ese club |
| Traspaso fuera de la liga | Se vende a su último precio, sin gastar transferencia |
| Corrección de datos | Se recalcula hasta 7 días después de la jornada; luego el resultado es definitivo |
| Empate en la tabla | Menos transferencias pagadas; si persiste, comparten posición |
| Dos clics en "fichar" | La clave de idempotencia evita cobrar dos veces |

**Sin cuota de entrada ni premios** hasta tener revisión legal y permiso de la pasarela.

---

## 3. Roadmap

### 3.1 Cómo leer las horas

Las 8 horas semanales son **tuyas**: revisar, ejecutar, entender y decidir. Yo escribo el código contigo, y mi parte de cada tarea suele ser de minutos. Lo que marca el ritmo son tu tiempo, las respuestas de los proveedores y las jornadas de la liga. Las fechas son objetivos (E, ±30%).

| Fase | Fechas objetivo | Tus horas | Costo mensual |
|---|---|---|---|
| 1. Datos | 28-dic a 17-ene | 24 | $0 |
| 2. Modelo base | 18-ene a 7-feb | 24 | $0 |
| 3. Web pública | 8-feb a 28-feb | 24 | $0 |
| 4. Operación en vivo | 1-mar a 18-abr | 16, más 4 jornadas seguidas | $0 |
| **Portafolio terminado** | **Mediados de abril** | **88** | **$0** |
| 5A. Jugadores | 19-abr a 16-may | 32 | $19, con tu aprobación |
| 5B. Mejora del modelo | 17-may a 13-jun | 32 | $0, o $19 si sigue activa 5A |
| 6. SaaS | Tras la puerta A → B | Por estimar | Unos $64 o más: Vercel $20, Supabase $25, datos $19. Faltan licencias, comisiones y abogado |
| 7. Fantasy | Solo si hay demanda | Por estimar | Por estimar |

### 3.2 Tareas y criterios

| Fase | Tareas principales | Depende de | Termina cuando... |
|---|---|---|---|
| 1 | Ver la sección 5 | Tus cuentas gratuitas | Repetir la carga no duplica y los marcadores cuadran |
| 2 | Referencia ingenua; Elo; Poisson; pruebas de fuga; backtest; informe; primer registro en vivo | Fase 1 | El informe se reproduce, pasan las pruebas de fuga y hay predicciones reales guardadas |
| 3 | Diseño con tus referencias; partidos; Match Center; historial; avisos; despliegue | Fase 2 y **tus referencias visuales** | Funciona en móvil, cumple contraste AA y cualquiera puede abrirla |
| 4 | Ventanas T-24 h y T-1 h; evaluación diaria; huella en Git; alertas; prueba de restauración; README | Fase 3 | 4 jornadas seguidas sin intervención |
| 5A | Muestra de 10 partidos; carga histórica; modelo de tiros; validación; ficha en el Match Center; regates | Permiso escrito de API-Football y tu aprobación del gasto | Tiros y tiros a puerta superan la referencia sencilla, o se documenta que no |
| 5B | Dixon-Coles; quitar margen; CLV; regresión; árboles si se justifican | Fase 4 y cuotas guardadas | La mejora se mantiene fuera de muestra, o se documenta que no la hay |
| 6 | Cuentas; paywall; pagos; explorador; más ligas | Puerta A → B completa | Pasan las pruebas de acceso y un cobro real completo |
| 7 | Reglas; mercado; ligas privadas; simulación | Fase 6 o decisión tuya | Una jornada beta se puntúa y se corrige bien |

### 3.3 Qué pasa con los 200 partidos

Según el calendario de openfootball, quedan 220 partidos, de la jornada 17 a la 38 (V).

- Si el registro empieza el 8 de febrero, cubrirá las jornadas 25 a 38: **140 partidos**.
- Los 60 restantes llegarían en la jornada 6 de la temporada 2027-28.
- Cada semana de retraso cuesta unas 10 predicciones.

Por eso, desde febrero las predicciones se registran aunque la web no exista.

### 3.4 Calendario de la fase 4 y de los jugadores

- Las 4 jornadas de prueba serían de la 29 a la 32 (13-mar a 17-abr), con un parón de tres semanas en medio. Si falla una, quedan las jornadas 33 a 36 para repetir la prueba.
- Al terminar 5A solo quedarían las jornadas 37 y 38. **El estreno real de los jugadores sería en agosto**, con la temporada 2027-28.
- Conviene cancelar el pago durante el verano si sus términos permiten conservar los datos.

---

## 4. Ideas nuevas

Impacto y esfuerzo: A alto, M medio, B bajo.

| # | Idea | Área | Impacto | Esfuerzo | Fase | Riesgo legal |
|---|---|---|---|---|---|---|
| 1 | **"¿Por qué este número?"**: ataque, defensa, localía y forma en una frase | Apostador | A | M | 3 | Bajo |
| 2 | **Combinada realista**: la probabilidad de que se cumplan varias cosas a la vez, calculada con la matriz y no multiplicando a ciegas | Apostador | A | M | 5B | Medio |
| 3 | Minutos en riesgo: aviso cuando un jugador rota mucho o vuelve de lesión | Apostador | A | M | 5A | Bajo |
| 4 | Convertidor de cuota a probabilidad, con el margen de la casa explicado | Apostador | M | B | 3 | Medio |
| 5 | **Tarjeta del partido** para compartir en WhatsApp y X, con la hora de la predicción | Viralidad | A | B | 4 | Bajo |
| 6 | Informe semanal "en qué fallamos" | Retención | A | B | 4 | Bajo |
| 7 | Reta al modelo: el usuario da su probabilidad y compara su Brier, sin dinero | Retención | A | M | 6 | Bajo |
| 8 | Seguir equipos y recibir un resumen antes de cada jornada | Retención | M | M | 6 | Bajo |
| 9 | Curva de calibración interactiva: tocar "60%" muestra esos partidos | Visualización | M | M | 4 | Bajo |
| 10 | Cómo cambió la probabilidad entre T-24 h y T-1 h, y por qué | Visualización | M | B | 5A | Bajo |
| 11 | Mapa de estilos de equipos según ataque y defensa | Visualización | M | B | 3 | Bajo |
| 12 | Puntos fantasy esperados con rango, no solo la media | Fantasy | M | M | 7 | Medio |
| 13 | Ligas privadas de pronósticos por probabilidades | Fantasy | M | M | 7 | Medio |
| 14 | Plan para creadores: tarjetas con su marca y textos listos | Monetización | M | M | 6 | Medio |
| 15 | Informe de temporada descargable, de pago único | Monetización | B | B | 6 | Medio |

**Las 3 mejores:**

1. **"¿Por qué este número?" (1).** Es lo que convierte una cifra en algo útil y lo que mejor se defiende en una entrevista.
2. **Tarjeta del partido (5).** Poco esfuerzo y cada imagen compartida lleva gente a la web.
3. **Informe "en qué fallamos" (6).** Pocos lo hacen y prueba el diferenciador sin gastar.

La 2 es muy buena para quien apuesta, pero necesita jugadores y mercado ya validados. Las ideas aprobadas se añaden al alcance de su fase; las demás quedan aquí.

---

## 5. Plan de la fase 1: datos

**Objetivo:** tener la Premier League cargada, limpia y actualizada, y empezar a guardar cuotas.

| # | Tarea | Horas | Listo cuando... |
|---|---|---|---|
| 1 | Repositorio, estructura, `CLAUDE.md`, linter, pruebas y CI | 2 | Una prueba mínima pasa en GitHub |
| 2 | Cuentas y claves en `.env` y en los secretos de GitHub | 1 | El sistema confirma que existen sin mostrarlas |
| 3 | Proyecto en Supabase y migraciones de la fase 1 | 2 | Se crean desde cero con un comando |
| 4 | RLS y prueba de acceso anónimo | 1 | El anónimo lee `public` y nada de `internal` |
| 5 | Captura de cuotas cruda | 2 | Hay una captura real con hora y créditos usados |
| 6 | Lector de openfootball con versión fija | 2 | Lee 16 temporadas y 6,080 partidos |
| 7 | Pruebas del lector: 0-0, descansos y play-offs | 1 | Fallan si se pierde un 0-0 |
| 8 | Equivalencias de equipos | 2 | 56 nombres quedan en 42 clubes, sin dudosos |
| 9 | Carga idempotente | 2 | Dos cargas seguidas dan las mismas filas |
| 10 | Controles de calidad | 2 | Cada temporada tiene 380 partidos y 38 por equipo |
| 11 | Contraste de una muestra con otra fuente | 1 | 50 marcadores revisados, con diferencias anotadas |
| 12 | Conector de football-data.org | 2 | Trae los resultados que faltan de 2026-27 |
| 13 | Unir ambas fuentes y registrar cambios | 1 | Un aplazado se mueve sin duplicarse |
| 14 | Tarea diaria con alertas | 2 | Funciona 3 días seguidos y avisa si falla |
| 15 | Informe de calidad, documentación y preguntas de entrevista | 1 | Puedes explicar cada paso |
| | **Total** | **24** | |

Las cuotas van en quinto lugar, antes que la historia, porque **las que no se guarden hoy no se recuperan gratis**; los marcadores históricos no se mueven.

**Lo que ya comprobé para esta fase (V):**

- Tu equipo tiene Python 3.12, Git, GitHub CLI y Node 24. No tiene Docker, así que las pruebas de base de datos correrán en GitHub o en un proyecto de Supabase aparte.
- A la **Championship de openfootball le faltan 2016-17 y 2017-18**. Los ascendidos de esos años usarán un valor inicial medio, y se documentará.
- La Championship 2025-26 tiene 557 partidos: los 552 de liga y 5 más, previsiblemente play-offs, que hay que separar.

**Riesgos de la fase:**

| Riesgo | Respuesta |
|---|---|
| football-data.org no permite guardar datos | Preguntar por correo; usar openfootball cuando se actualice y carga manual entretanto |
| The Odds API no cubre O/U 2.5 o BTTS | Guardar 1X2 y lo que haya; documentarlo |
| Un nombre de equipo no coincide | Revisión manual, nunca unión automática |

---

## 6. Cierre de la fase 0

### Decisiones tomadas (las puedes revertir)

- Fantasy de temporada en dos mitades, sin dinero, y solo si hay demanda.
- Fase 1 desde el 28 de diciembre, con las cuotas antes que la historia.
- Ideas 1, 5 y 6 incluidas en las fases 3 y 4.
- Valor inicial medio para los ascendidos sin datos de Championship.

### Por verificar

| Punto | Cuándo |
|---|---|
| Permisos de API-Football y football-data.org por escrito | Antes de 5A y durante la fase 1 |
| Cobertura real de O/U 2.5 y BTTS | Tarea 5 |
| Si la hipótesis de diferenciación interesa a usuarios reales | Tras la fase 3 |
| Precios de la fase 6 | Antes de la puerta A → B |

### Cinco preguntas de entrevista sobre la fase 0

1. **¿Por qué no usas scraping?** Que un dato sea visible no da permiso para usarlo; un proyecto público debe poder defender el origen de sus datos.
2. **¿Por qué por lotes y no en tiempo real?** Las predicciones son previas al partido. Un servidor permanente añadiría costo y fallos sin beneficio.
3. **¿Cómo pruebas que no cambias tus predicciones?** La base bloquea ediciones y una huella diaria pública permite detectar cambios.
4. **¿Por qué no divides los partidos al azar?** Se entrenaría con partidos futuros. El walk-forward imita el uso real.
5. **¿Superas al mercado?** No lo afirmo. Mido calibración y comparo contra cuotas en vivo; confirmar una ventaja pequeña exige miles de apuestas.

### Qué necesito de ti

1. Tu "aprobado" a la 0C, que cierra la fase 0 y autoriza a escribir código.
2. Las dos cuentas gratuitas y un proyecto de Supabase, con las claves guardadas fuera del chat.
3. Decir si el repositorio de GitHub puede ser **público**. Recomiendo que sí: es tu portafolio y ahí GitHub Actions es gratis.
