# Resumen del proyecto

Actualizado: 22-dic-2026

## Dónde estamos

- **Fase 0 (plan):** 0A (viabilidad) y 0B (diseño técnico) aprobadas. 0C (producto y roadmap) aprobada el 22-dic. **Fase 0 terminada.**
- **Fase 1 (datos), en curso desde el 22-dic:** Supabase cargado con 14,188 partidos, primera captura de cuotas hecha y tareas automáticas en marcha. Falta verlas funcionar 3 días seguidos.
- **Fase 2 (modelo base), en curso:** Elo y Poisson superan con claridad a la referencia en 1X2 (Log-Loss 0.965 y 0.964 frente a 1.065). En Over 2.5 y BTTS la mejora aún no está demostrada. Registro en vivo activado para la jornada del 26-dic.
- **Fase 3 (web), adelantada al 22-dic:** segunda versión, rediseñada con tus referencias, funcionando en local. Falta que la apruebes y publicarla. Todo son datos reales o cálculos del modelo, salvo las jugadas y notas del simulador, que llevan aviso.
- Cuentas de football-data.org, The Odds API, Supabase y PitchAPI conectadas. Sin gastos.
- **El fantasy se construirá** y se estrena en agosto de 2027 (decisión del dueño, 22-dic).

## Para retomar

**Último día de trabajo (22-dic):**
- **Ya en `main`:** lista de Jugadores con estadísticas reales, métricas reales de equipo, nuestro Elo y mejores fotos (pull requests #5, #6 y #7).
- **En un pull request, sin unir a `main`:** mapa de tiros, alineaciones reales, probabilidades por jugador y simulador con goles esperados en vez de un solo marcador (rama `tiros-y-alineaciones`). Sus tablas ya están en Supabase, con los 160 partidos jugados.
- Te quedas con las camisetas propias por ahora; los escudos necesitan permiso de los clubes.
- **La web no está publicada.**

**Ver la web:** en la carpeta `web`, ejecutar `npx next build` y `npx next start -p 3100`, y abrir http://localhost:3100.

**Siguiente paso:**
1. Revisar el simulador en el navegador y unir la rama `tiros-y-alineaciones` a `main`, con tu aprobación.
2. 25 y 26-dic: comprobar que se guardan las primeras predicciones en vivo de los cuatro modelos.
3. Con tu visto bueno al diseño, publicar en Vercel.

## Qué vamos a construir

Una web en español con **estadísticas y probabilidades de fútbol para quien apuesta y quiere decidir con datos**. No es una casa de apuestas.

- **Primera liga:** Premier League.
- **Mercados del MVP:** 1X2, Over/Under 2.5, BTTS y matriz de marcadores.
- **Después del MVP (fase 5A):** probabilidades por jugador, como 2 o más tiros o regates completados.
- **Pantallas del MVP:** partidos, Match Center básico e historial del modelo.
- **Objetivos, en orden:** portafolio para entrevistas, aprender y, si se cumplen las condiciones, un SaaS.

**Se muestra:** probabilidades, cuota justa (`1 ÷ probabilidad`), estadísticas, comparación con el mercado e historial completo de aciertos y fallos.

**No se muestra:** apuestas, enlaces a casas, "apuesta a esto", Kelly ni promesas de ganancia. Las cuotas y el +EV simulados se quitaron de la web (decisión 50).

## Conclusión de viabilidad

- El portafolio (fases 0-4) es viable con **$0 al mes**.
- Los datos de jugador (fase 5A y fantasy) costarían unos **$21 al mes** con apifootball.com, siempre con tu aprobación previa.
- El portafolio quedaría listo hacia **mediados de abril de 2027**, con 8 horas tuyas por semana (estimado, ±30%).
- El SaaS queda para después: ninguna pasarela ha confirmado que acepte el producto.

## Cómo funcionará

1. **Python en GitHub Actions** descarga los datos, los revisa y calcula las probabilidades.
2. **Supabase** los guarda. Los datos con licencia quedan en una zona privada.
3. **Next.js** muestra los resultados en la web.

- **Modelos, en orden:** referencia ingenua, Elo, Poisson y, en la fase 5B, Dixon-Coles y otros si mejoran.
- **Horarios:** una predicción unas 24 horas antes del partido y otra en la última hora.
- **Historial verificable:** las predicciones no se editan ni se borran, y una huella diaria en Git delataría cambios.
- **Jugadores:** la probabilidad combina su ritmo, los minutos esperados y el rival, siempre con la condición "si es titular" o "si juega". Primero tiros y tiros a puerta; después regates completados y goleador.

## Lo que descubrimos

**Datos**
- openfootball tiene 16 temporadas completas de la Premier League (2010-11 a 2025-26): 6,080 partidos, sin duplicados y de uso libre.
- Su temporada 2026-27 está parada desde el 20-sep, con 50 de 380 marcadores. Para el presente usaremos football-data.org.
- El MVP solo necesita marcadores y fechas.
- Varias métricas avanzadas (xT, VAEP, presiones, tracking) siguen bloqueadas por falta de licencia.

**Detalles que la carga de datos debe resolver**
- Hay 56 nombres para 42 clubes, como "Manchester City" y "Manchester City FC".
- En 2025-26 y 2026-27, los 0-0 vienen en otro formato; un lector descuidado los perdería.
- A la Championship le faltan 2016-17 y 2017-18, útiles para estimar ascendidos.
- Faltan 381 marcadores al descanso, todos de partidos 0-0, así que se pueden deducir.

**Jugadores**
- En la fase 0 no encontramos una fuente gratuita de tiros y regates con permiso de uso; después apareció PitchAPI (abajo). Candidata de pago: **apifootball.com**, a $21/mes con la Premier y 15 días de prueba. **No es API-Football** (api-football.com, $19/mes), que no ha respondido.
- apifootball.com respondió por correo el 22-dic: permite el uso descrito (web gratis o de pago), entrenar modelos y conservar los datos, y no pide licencia adicional para un fantasy sin premios. No tiene licencia de logos ni fotos: no usaremos los suyos.
- Su documentación incluye minutos, goles, asistencias, tarjetas, tiros y regates por jugador y partido. Falta comprobar temporadas históricas, calidad y el significado de los valores vacíos. Sus términos web hablan de uso "personal, no comercial" sin su consentimiento, así que hay que conservar el correo.
- Sportmonks tiene los datos, pero prohíbe guardarlos o publicarlos sin permiso escrito.
- The Odds API tiene cuotas de tiros por jugador, pero no de regates.

- **FPL-Core-Insights** (gratis, en GitHub) da goles, asistencias, minutos, tiros, xG, xA y ocasiones creadas por jugador y partido. No trae regates. Sus minutos dan a veces menos partidos jugados que football-data.org; usamos solo los suyos. No aclara los permisos de sus fuentes: sirve para la web gratis, no para cobrar.
- 7 de los 466 jugadores con minutos no tienen ficha en football-data.org. Las equivalencias dudosas se revisan a mano en `data/player_aliases.csv`.

- **Ben Griffis** publica xG, PPDA y Field Tilt por equipo y partido desde 2021-22. Lo usamos en privado (`futbol team-stats`) para el modelo en prueba; publicar sus cifras exige su permiso.
- **PitchAPI** ofrece gratis PPDA y otras métricas avanzadas y permite publicarlas. Comprobada con los 160 partidos jugados: marcadores, posesión, tiros y xG coinciden con otras fuentes. Su PPDA ordena a los equipos casi igual que el de Griffis, pero sale algo más bajo: no mezclar los dos. Es muy reciente y no dice de dónde salen sus datos; la clave va en `PITCHAPI_API_KEY`.
- **PitchAPI también da** tiros, alineaciones, minutos y asistencias por partido. Los goles de los tiros dan el marcador en los 160 partidos, y las cifras por jugador coinciden con FPL-Core-Insights (los tiros, con una diferencia máxima de uno). Los nombres que no se unen solos se revisan a mano en `data/pitchapi_aliases.csv`; quedan 3 sin identificar.
- **Orientación del campo:** la fuente mide la banda al revés en los tiros y en las alineaciones; ya está corregido en `web/lib/shots.ts`.

**Cuotas**
- Primera captura (22-dic, casas británicas): 1X2 y BTTS en 10 de 10 partidos; Over/Under 2.5 en 8 de 10 y con 3 casas como máximo.
- El plan gratuito de The Odds API da 500 créditos al mes. Estimo un uso de unos 220 en un mes de 5 jornadas.
- La comparación con el mercado solo existirá en vivo, porque no hay cuotas históricas gratuitas con licencia.

**Competencia**
- Opta ya publica tiros esperados por jugador, en inglés.
- Nuestro diferenciador, aún por probar con usuarios: probabilidad por línea ("2 o más tiros"), historial verificable y explicaciones claras en español.

**Pagos desde Honduras**
- Stripe y Polar no incluyen Honduras en sus listas.
- Dodo Payments sí, pero prohíbe apuestas. Será la primera a consultar, describiendo el producto tal como es.

**Expectativas**
- 200 partidos no demuestran rentabilidad. Confirmar una ventaja del 3% exigiría unas 4,300 apuestas (estimado).
- Si se registra desde febrero, habrá unas 140 predicciones en vivo esta temporada; las 200 llegarían en la siguiente.
- El valor del proyecto estará en la calibración y la transparencia.

## Decisiones

**Aceptadas**
- Historia con openfootball y temporada actual con football-data.org.
- Guardar cuotas de The Odds API desde la fase 1.
- Usuario principal: quien apuesta y busca datos.
- Web en Next.js.
- 8 horas por semana, sin fecha límite.
- Reservar 2025-26 como prueba final, usada una sola vez.
- Usar la Championship para estimar a los equipos ascendidos.
- Dejar API-Football fuera del MVP (fases 1-4).
- Registrar predicciones en vivo al cerrar la fase 2.
- La lista de lo que se muestra y lo que no.
- Añadir probabilidades por jugador.
- Jugadores en una fase 5A, tras la operación en vivo.
- Cálculo por lotes con GitHub Actions; ventanas de T-24 h y T-1 h.
- Datos internos separados de los públicos; predicciones inalterables con huella diaria en Git.
- Recharts para los gráficos.
- Estrenar el fantasy en agosto de 2027, tras la 5A y antes de la 5B; temporada en dos mitades, sin dinero.
- Usar apifootball.com para los datos de jugador, tras una prueba y con aprobación del gasto.
- Capturar cuotas antes que cargar la historia.
- Incluir "¿Por qué este número?", tarjeta del partido e informe de fallos en las fases 3 y 4.
- Valor inicial medio para ascendidos sin datos de Championship.
- Repositorio público en GitHub.

## Pendientes

**Tuyos**
- [x] Aprobar la Parte 0A.
- [x] Aprobar la Parte 0B.
- [x] Aprobar la Parte 0C y el repositorio público.
- [x] Crear la cuenta de Supabase.
- [x] Crear el proyecto Football-Prediction en Supabase.
- [x] Poner las tres claves en `.env` y en los secretos de GitHub.
- [x] Consultar permisos de datos de jugador (respondió apifootball.com, no API-Football).
- [ ] Guardar el correo de apifootball.com como prueba del permiso.
- [x] Crear la cuenta gratuita en [football-data.org](https://www.football-data.org/client/register).
- [x] Crear la cuenta gratuita en [The Odds API](https://the-odds-api.com/).
- [ ] Decidir si la web muestra Poisson para todos los mercados (propuesta en el informe de la fase 2).
- [ ] Elegir el nombre del proyecto (no bloquea).
- [x] Reunir las referencias visuales para la fase 3.
- [ ] Aprobar el rediseño de la web y su publicación.
- [x] Decidir si las cuotas y el +EV simulados se publican: se quitaron (decisión 50).
- [ ] Poner el logo en `web/public/logos/leagues/premier-league.svg`, si tienes permiso para usarlo.

**Míos**
- [x] Parte 0B: diseño técnico.
- [x] Parte 0C: producto, roadmap y plan de la fase 1.
- [x] Fase 1: código de carga, equivalencias, controles, cuotas y tareas diarias, con 79 pruebas al cerrarla.
- [x] Fase 1: aplicar a Supabase, cargar la historia y hacer la primera captura real.
- [ ] Fase 1: ver la tarea diaria funcionar 3 días seguidos.
- [x] Fase 1: contrastar una muestra de marcadores con otra fuente (50 de 50 coinciden).
- [x] Fase 1: comprobar la cobertura de cuotas.
- [x] Fase 1: informe de calidad y preguntas de entrevista.
- [x] Fase 2: referencia ingenua, Elo, pruebas de fuga y evaluación histórica.
- [x] Fase 2: Poisson con matriz de marcadores, Over/Under y BTTS.
- [x] Fase 3: primera versión local (portada, partidos, partido, comparar, simular, estadísticas, equipos e historial).
- [x] Fase 3: rediseño con tus referencias y simulador de partido.
- [x] Fase 3: portada y Partidos según tus imágenes, y fotos de goleadores con créditos.
- [x] Fase 3: estadísticas reales de jugador, con carga diaria (`futbol stats`).
- [ ] Fase 3: comprobar la primera carga automática de `futbol stats`, cuando la rama esté en `main`.
- [x] Fase 3: xG y posesión reales en equipos y portada; después, mapa de tiros.
- [ ] Verano de 2027: `futbol stats` fallará cada día hasta que la fuente publique la temporada nueva; pausarlo o adaptarlo.
- [ ] Fase 3: actualizar plantillas, fotos y fichas de forma automática (hoy a mano: `futbol players`, `photos` y `profiles`).
- [ ] Fase 3: publicar en Vercel, con tu aprobación.
- [ ] Fase 2: comprobar las primeras predicciones en vivo (25 y 26-dic).
- [ ] Fase 2: comparar `poisson-xg` con `poisson` cuando haya suficientes partidos en vivo.
- [x] Comprobar PitchAPI y sustituir las métricas simuladas de equipo por las reales.
- [x] Poner `PITCHAPI_API_KEY` en los secretos de GitHub.
- [x] Mostrar nuestro Elo y mejorar las fotos de los 50 primeros. Sin foto libre: Alysson, Thierno Barry, Diego Gómez y Johan Manzambi.
- [x] Mapa de tiros, alineaciones y tiros de jugador reales (PitchAPI).
- [ ] Alineación confirmada antes del partido: PitchAPI la publica cerca del inicio; haría falta una tarea en esa hora.

**Sin verificar:** precios, campos y términos de API-Football, porque su web bloqueó mi acceso. No afecta al MVP.

## Qué pediste para la web y aún no tiene datos reales

En la web local, solo son simuladas las jugadas y notas del simulador, y llevan aviso; las métricas de equipo, los tiros y las alineaciones ya son reales. Antes de un partido se muestra el último once de cada equipo, no una predicción. Las lesiones y los escudos no se muestran. Las fotos de los goleadores son de Wikimedia Commons, con licencia libre y créditos en `/creditos`; se renuevan con `futbol photos` y el encuadre (`focus` en `web/data/photos.json`) se anota a mano. No usarlas en anuncios: la licencia cubre la foto, no la imagen del jugador.

| Pedido | Motivo | Cuándo |
|---|---|---|
| Fichas de jugador, radares y duelos | Falta decidir si basta PitchAPI (gratis) o hace falta apifootball.com ($21/mes) | Fase 5A |
| Tiros, posesión, tarjetas y córners en la simulación | Hoy se simulan; ya hay datos reales para ajustarlos | Por revisar en la 5A |
| Regates por jugador | Ya hay fuente (PitchAPI) | Sin fecha |
| Valor de mercado | Sin fuente | Sin fecha |

## Fases

| Fase | Contenido | Fechas objetivo | Costo mensual | Estado |
|---|---|---|---|---|
| 0 | Plan | Diciembre | $0 | Terminada |
| 1 | Datos | 22-dic a 17-ene | $0 | En curso |
| 2 | Modelo base | Adelantada al 22-dic; límite 7-feb | $0 | En curso |
| 3 | Web pública | Adelantada al 22-dic; límite 28-feb | $0 | En curso |
| 4 | Operación en vivo | 1-mar a 18-abr | $0 | Pendiente |
| 5A | Probabilidades por jugador | 19-abr a 16-may; estreno real en agosto | $21 | Pendiente |
| 5B | Mejora del modelo | Después del fantasy | $21 si sigue 5A | Pendiente |
| 6 | SaaS, si se cumple la puerta A → B | Por definir | Por estimar | Pendiente |
| 7 | Fantasy (confirmado) | 17-may a mediados de agosto | $21, compartido con 5A | Pendiente |

## Documentos

- [docs/fase-0/0A-viabilidad.md](docs/fase-0/0A-viabilidad.md): análisis completo, matriz de métricas, riesgos, enlaces a las fuentes y borradores de correo (ninguno enviado).
- [docs/fase-0/0B-diseno-tecnico.md](docs/fase-0/0B-diseno-tecnico.md): arquitectura, base de datos, modelos y probabilidades por jugador.
- [docs/fase-0/0C-producto.md](docs/fase-0/0C-producto.md): competidores, fantasy, roadmap, ideas y plan de la fase 1.
- [docs/fase-1/informe-calidad.md](docs/fase-1/informe-calidad.md): qué datos tenemos, qué se comprueba y sus límites.
- [docs/fase-2/modelo-base.md](docs/fase-2/modelo-base.md): resultados de la referencia, Elo y Poisson.
- [docs/decisiones.md](docs/decisiones.md): cada decisión con su motivo y alternativas.
