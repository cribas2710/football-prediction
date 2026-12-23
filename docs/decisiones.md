# Registro de decisiones

Estado `propuesta` = falta el "aprobado" del dueño.

| # | Fecha | Decisión | Motivo | Alternativas | Estado |
|---|---|---|---|---|---|
| 1 | 2026-12-21 | Historia con openfootball; temporada actual con football-data.org | openfootball tiene 16 temporadas completas en CC0, pero 2026-27 está parada desde el 20-sep | API-Football; carga manual | aceptada |
| 2 | 2026-12-21 | Reservar 2025-26 como prueba final de un solo uso | Es la última temporada completa | Reservar 2024-25 | aceptada |
| 3 | 2026-12-21 | Usar la Championship para estimar a los ascendidos | No tienen historia reciente en la Premier League | Valor inicial fijo | aceptada |
| 4 | 2026-12-21 | API-Football fuera del MVP | El MVP solo necesita marcadores y fechas; sus términos exigen consulta | Contratar Pro | aceptada |
| 5 | 2026-12-21 | Registrar predicciones en vivo al cerrar la fase 2 | Quedan unos 220 partidos de la temporada | Esperar a la fase 4 | aceptada |
| 6 | 2026-12-21 | Web de estadísticas, probabilidades y cuota justa; sin aceptar apuestas, enlaces a casas, +EV ni Kelly | Las pasarelas revisadas prohíben o restringen apuestas | Mostrar +EV con avisos | aceptada |
| 7 | 2026-12-21 | Guardar cuotas de The Odds API desde la fase 1 | El histórico solo está en planes pagados | Empezar en la fase 5 | aceptada |
| 8 | 2026-12-21 | Usuario principal: quien apuesta y busca datos para decidir | Es la visión del dueño | Aficionado analítico (recomendación inicial) | aceptada |
| 9 | 2026-12-21 | Next.js para la web | Valor en el CV; web pequeña | Herramienta más simple | aceptada |
| 10 | 2026-12-21 | Planificar con 8 h por semana, sin fecha límite | Confirmado por el dueño | — | aceptada |
| 11 | 2026-12-21 | Añadir probabilidades por jugador (tiros, regates y similares) | Petición del dueño | Solo mercados de partido | aceptada |
| 12 | 2026-12-21 | Construirlas en una fase 5A, tras la operación en vivo; la antigua fase 5 pasa a 5B | Necesitan datos de pago con permiso y reutilizan la base de las fases 1-4 | Adelantarlas a la fase 2; dejarlas al final | aceptada |
| 13 | 2026-12-21 | API-Football como candidata para datos de jugador, tras respuesta escrita | Tiene los campos y cuesta $19/mes; Sportmonks supera el tope y prohíbe guardar datos sin permiso | Sportmonks; StatsBomb solo para practicar | aceptada |
| 14 | 2026-12-21 | Cálculo por lotes con GitHub Actions y ventanas de T-24 h y T-1 h | $0 al mes; tolera retrasos de las tareas programadas | FastAPI permanente; horas exactas | aceptada |
| 15 | 2026-12-21 | Esquemas `internal` y `public` con RLS; predicciones inalterables con huella diaria en Git | Protege datos con licencia y hace verificable el historial | Un solo esquema; confiar solo en la base | aceptada |
| 16 | 2026-12-21 | Recharts para los gráficos | La más sencilla con React para una web pequeña | ECharts; Visx | aceptada |
| 17 | 2026-12-21 | Fantasy de temporada en dos mitades, sin cuota ni premios, solo si hay demanda (condición sustituida por la 22) | Más retención y menos riesgo legal que el formato semanal; ya existe un Fantasy oficial | DFS semanal; no hacerla | aceptada |
| 18 | 2026-12-21 | Fase 1 desde el 28-dic; capturar cuotas antes que cargar la historia | Las cuotas no guardadas no se recuperan gratis | Orden inverso | aceptada |
| 19 | 2026-12-21 | Incluir "¿Por qué este número?", tarjeta del partido e informe de fallos en las fases 3 y 4 | Mejor relación entre impacto y esfuerzo | Dejarlas para la fase 6 | aceptada |
| 20 | 2026-12-21 | Valor inicial medio para ascendidos sin Championship (faltan 2016-17 y 2017-18) | Hueco en openfootball | Buscar otra fuente | aceptada |
| 21 | 2026-12-21 | Repositorio público en GitHub | Portafolio visible y Actions gratis | Repositorio privado | aceptada |
| 22 | 2026-12-22 | Construir el fantasy sin esperar a que haya demanda | El dueño lo ve como la vía para atraer usuarios | Solo si hay demanda (recomendación inicial) | aceptada |
| 23 | 2026-12-22 | Estrenarlo en agosto de 2027, tras la 5A y antes de la 5B | Empieza con la temporada y reutiliza los datos de jugador | Estreno a mitad de temporada; después de la 5B | aceptada |
| 24 | 2026-12-22 | apifootball.com como candidata para datos de jugador; sustituiría a la 13 | Permiso por correo, campos necesarios y $21/mes; es otra empresa que API-Football | Esperar a API-Football ($19/mes) | aceptada |
| 25 | 2026-12-22 | 2026-27 sale solo de football-data.org; los 50 marcadores de openfootball sirven de contraste | Una fuente por temporada evita contradicciones y da una comprobación independiente | Mezclar ambas | aceptada |
| 26 | 2026-12-22 | Guardar en la base la respuesta cruda de las cuotas y no la de football-data.org | Menos claves; la segunda no aclara si permite guardarla completa | Almacenamiento de Supabase para todo | aceptada |
| 27 | 2026-12-22 | Tope propio de 450 créditos de cuotas al mes | Margen antes del límite de 500 | Sin tope | aceptada |
| 28 | 2026-12-22 | Elo con k=15, home=40, carry=0.85, gap=200 y margen de goles | Mejor Log-Loss de 270 combinaciones en desarrollo | Valores habituales sin ajustar | aceptada |
| 29 | 2026-12-22 | Evaluar los modelos 24 horas antes del partido | Es el horario más exigente de los dos previstos | Una hora antes | aceptada |
| 30 | 2026-12-22 | Ascendidos sin datos de Championship: media de los equipos que descendieron | Ocupan su lugar en la liga y ya se conoce al empezar la temporada; concreta la decisión 20 | Media de la liga | aceptada |
| 31 | 2026-12-22 | Poisson con más peso a lo reciente (mitad cada 270 días) desde la fase 2 | La liga cambia de una época a otra; se eligió en desarrollo. A la 5B le queda la corrección de marcadores bajos de Dixon-Coles | Todos los partidos con el mismo peso | aceptada |
| 32 | 2026-12-22 | Registrar en vivo los tres modelos | Permite compararlos con partidos reales sin elegir ya | Solo uno | aceptada |
| 33 | 2026-12-22 | Mostrar Poisson en todos los mercados, con Over 2.5 y BTTS "en prueba" | Una sola matriz evita contradicciones; en 1X2 rinde parecido a Elo | Elo para 1X2 y Poisson para goles | propuesta |
| 34 | 2026-12-22 | Guardar `trained_until` y `git_commit` en cada predicción y no en la versión del modelo | El modelo se actualiza con cada resultado | Una versión por reajuste | aceptada |
| 35 | 2026-12-22 | Publicar primero la web gratis; jugadores y fantasy se ven como "en preparación" | No hay gasto hasta la fase 5A | Esperar a tener datos de jugador | aceptada |
| 36 | 2026-12-22 | Camisetas propias con los colores de cada club; fotos solo de Wikimedia Commons con licencia y crédito | No tenemos licencia de escudos ni fotos | Escudos oficiales | aceptada |
| 37 | 2026-12-22 | Nombre provisional "Proyecto FP" | El dueño aún no elige nombre | Bloquear la web hasta tenerlo | aceptada |
| 38 | 2026-12-22 | Estilo: azul marino, azul para el local y naranja para el visitante; el campo se reparte según la probabilidad; sin degradados ni textos de relleno | Referencias del dueño; los dos colores se distinguen con daltonismo | Plantilla de panel genérica | propuesta |
| 39 | 2026-12-22 | Tabla `forecasts` para la web, aparte de `match_predictions` | Se recalcula a diario; el historial en vivo no se puede mezclar con recálculos | Una sola tabla | aceptada |
| 40 | 2026-12-22 | "Puntos esperados" salen de las probabilidades del modelo antes de cada partido, no del xG | No tenemos datos de xG | No mostrarlos | propuesta |
| 41 | 2026-12-22 | Rediseño completo de la web con las referencias y textos del dueño (paneles oscuros, tres columnas, degradados suaves); sustituye al estilo de la 38 | El primer diseño no gustó | Retocar el anterior | propuesta |
| 42 | 2026-12-22 | Mostrar cuotas y +EV **simulados** y etiquetados; cambia parte de la 6 | Lo pide el dueño. Las cuotas reales de The Odds API no se pueden redistribuir y las pasarelas restringen las apuestas | No mostrarlos (recomendación antes de publicar) | propuesta |
| 43 | 2026-12-22 | Métricas sin fuente (xG, posesión, PPDA, onces, jugadas) simuladas, con aviso visible y un interruptor por métrica en `web/lib/data-source.ts` | Permite ver el diseño completo sin presentar como real lo que no lo es | Dejar esos paneles vacíos | propuesta |
| 44 | 2026-12-22 | Goleadores y plantillas reales de football-data.org en `web/data/players.json`, que se renueva con `futbol players` | Es gratis y evita inventar nombres; una asistencia ausente se muestra como "–" | Jugadores inventados | propuesta |
| 45 | 2026-12-22 | La precisión del modelo en el simulador usa resultados reales; sin lesiones ni ROI inventados | Una validación falsa quitaría valor al proyecto | Copiar las cifras de la referencia | propuesta |
| 46 | 2026-12-22 | "Inicio" (resumen de la liga) y "Partidos" (lista completa con cuotas y mercados) como secciones separadas; menú solo con ligas y panel de partidos por día o jornada | El dueño pidió seguir su imagen; cada página responde a una pregunta distinta | Unir todo en "Partidos" | propuesta |
| 47 | 2026-12-22 | Fotos de los goleadores desde Wikimedia Commons con `futbol photos`; el programa se identifica con el enlace público del repositorio | Wikimedia pide un contacto y el dueño lo autorizó; solo licencias que permiten uso comercial, sin fotos con menores | Fotos sin licencia o de pago | aceptada |
| 48 | 2026-12-22 | Jugadores: los 50 primeros en lista, con filas altas y foto circular grande; las estadísticas nuevas son solo reales (medias por partido, parte de los goles del equipo, penales y puesto en el club) | Se reconoce mejor a cada uno; inventar tiros o regates de una persona resta credibilidad | Tarjetas (probadas y rechazadas por el dueño); lista de 100; tiros y regates simulados | aceptada |
| 49 | 2026-12-22 | Portada: gráficas de dos en dos, "Marcan los dos" y "Más de 2.5" debajo, y "Favoritos más claros" y "Rachas en curso" en el lateral | Lo pidió el dueño: el lateral debe ayudar a decidir | Cuatro gráficas en una fila | aceptada |
| 50 | 2026-12-22 | Quitar de la web las cuotas y el +EV simulados; sustituye a la 42 | Quien apuesta podría tomar cifras inventadas por reales. Quedan las probabilidades y la cuota justa, que salen del modelo | Mantenerlos con aviso | aceptada |
| 51 | 2026-12-22 | Estadísticas avanzadas de FPL-Core-Insights, con `futbol stats` cada día: detalle por partido en `internal`, totales de temporada en `public.player_stats` y enlace a la fuente. Sustituye los xG y xA simulados de jugador | Es gratis, cubre los 160 partidos jugados y coincide en marcadores. Su autor permite usarla en webs, pero no aclara los permisos de sus propias fuentes: hay que sustituirla antes de cobrar | open-matchday (casi sin xG); apifootball.com ($21/mes) | aceptada |
| 52 | 2026-12-22 | Edad, altura y país de los goleadores desde Wikidata con `futbol profiles` | Licencia CC0; el dato dudoso queda vacío y los errores comprobados se corrigen en `FIXES` | Escribirlos a mano | aceptada |
| 53 | 2026-12-22 | Registrar en vivo un cuarto modelo en prueba, `poisson-xg` (30% goles y 70% xG, mitad de peso cada 180 días), sin mostrarlo en la web | En 2023-25 baja el Log-Loss de 1X2 de 0.9578 a 0.9538, pero el intervalo del 95% incluye el 0: falta demostrarlo en vivo | Sustituir ya al Poisson actual | aceptada |
| 54 | 2026-12-22 | xG por equipo de los archivos de Ben Griffis, solo en `internal` | Son completos desde 2021-22 y coinciden con nuestros marcadores, pero no declaran licencia: hace falta permiso para publicar sus cifras | Publicarlos sin permiso | aceptada |
| 55 | 2026-12-22 | No usar soccerdata para WhoScored ni football-data.co.uk | WhoScored prohíbe copiar o descargar sus datos sin licencia; football-data.co.uk, el uso comercial y por programas automáticos o de IA | Leerlos de todas formas | aceptada |
| 56 | 2026-12-22 | Métricas de equipo de PitchAPI, con `futbol metrics` cada día: respuesta original en `internal`, cifras por equipo y partido en `public` | En los 160 partidos jugados coinciden todos los marcadores; posesión, tiros y xG son casi idénticos a FPL-Core y el Field Tilt, muy parecido al de Griffis. No dice de dónde salen sus datos: revisar antes de cobrar | FPL-Core (no permite calcular el PPDA) | aceptada |
| 57 | 2026-12-22 | PPDA de la temporada = suma de pases del rival / suma de acciones defensivas | Un partido extremo no distorsiona la cifra | Media de los partidos | aceptada |
| 58 | 2026-12-22 | Goles − xG y goles evitados solo cuentan los partidos que ya tienen métricas | Las métricas llegan al día siguiente: mezclarlos daría diferencias falsas | Contar el xG que falta como 0 | aceptada |
| 59 | 2026-12-22 | Fuerza de los equipos con nuestro Elo (`team_ratings`, se recalcula con `futbol publish`) | Ordena a los 20 equipos casi igual que ClubElo (correlación 0.975) y no depende de nadie. No cuenta competiciones europeas | ClubElo: su API no respondió y no encontramos condiciones de uso | aceptada |
| 60 | 2026-12-22 | No usar SoFIFA ni Sofascore | SoFIFA bloquea programas y sus retratos son del videojuego de EA; Sofascore dice que sus acuerdos no le dejan compartir datos por API | Leerlos con soccerdata | aceptada |
| 61 | 2026-12-22 | Fotos de Commons elegidas a mano para algunos jugadores (`FILES` en `photos.py`) | La de Wikipedia puede ser vieja, borrosa o de lado | Solo la foto principal de Wikipedia | aceptada |
