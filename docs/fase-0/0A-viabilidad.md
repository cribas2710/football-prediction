# Parte 0A: viabilidad

Fecha: 21-dic-2026. Estado: **aprobada por el dueño el 21-dic-2026**. No es asesoría legal.

**Recomendación:** el portafolio (fases 0-4) es viable con $0 al mes. El SaaS con herramientas de apuestas hoy no tiene una pasarela que lo admita; decide sobre él después de la fase 4.

**Etiquetas:** `V` = VERIFICADO (abrí la fuente o descargué los datos el 21-dic-2026), `E` = ESTIMADO (cálculo o criterio mío), `PV` = POR VERIFICAR.

---

## 1. Lo que entendí

1. Una web pública en español con probabilidades de fútbol calibradas y un historial que no se puede maquillar.
2. Primero es un portafolio para entrevistas de datos e IA; segundo, una forma de aprender; el SaaS es opcional.
3. MVP: Premier League; 1X2, Over/Under 2.5, BTTS y matriz de marcadores.
4. Tres pantallas en el MVP: partidos, Match Center básico e historial del modelo.
5. Los modelos van de simple a complejo, y ninguno avanza sin medirse contra el anterior.
6. Cada predicción se guarda antes del partido y no se edita.
7. No se usa ningún dato sin permiso claro, ni scraping.
8. Pagos, explorador de jugadores y fantasy quedan detrás de la puerta A → B.
9. Trabajo por fases, con tu "aprobado" entre cada una.
10. Las referencias visuales llegarán en la fase 3; no diseño pantallas antes.

---

## 2. Preguntas bloqueantes

| # | Pregunta | Qué cambia | Mi recomendación |
|---|---|---|---|
| 1 | ¿Cuántas horas por semana tienes, y hay fecha límite? | Todo el calendario de la Parte 0C | Si no lo sabes, planifico con 8 h y sin fecha |
| 2 | ¿Has hecho algo con React o Next.js? | El stack web y el tamaño de la fase 3 | Next.js aunque sea nuevo para ti: pesa en el CV y la web es pequeña |
| 3 | ¿Aceptas crear una cuenta gratuita en football-data.org para los resultados de la temporada actual? | Sin ella no hay operación en vivo (ver 4, riesgo 1) | Sí |
| 4 | ¿Aceptas crear una cuenta gratuita en The Odds API y guardar cuotas desde la fase 1? | Las cuotas no guardadas solo se recuperan con un plan pagado | Sí; solo guardar, sin usarlas hasta la fase 5 |
| 5 | ¿La web pública muestra herramientas de apuesta (+EV, Kelly) o solo análisis? | Marca, avisos legales y opciones de cobro futuras | Solo análisis: "modelo contra mercado" en el historial, sin +EV ni Kelly |

**Respuestas del dueño (21-dic-2026):** 8 h por semana sin fecha límite; Next.js; sí a las dos cuentas gratuitas. Sobre la 5: la web no es de apuestas, sino de estadísticas y probabilidades en las que se apoya quien apuesta. Ver la propuesta en 5.3.

Las claves de esas cuentas las guardarás tú en un archivo `.env`; no me las pases por el chat.

---

## 3. Matriz de datos

### 3.1 Fuentes y condiciones

| Código | Fuente | Lo comprobado | Licencia para este proyecto | Estado |
|---|---|---|---|---|
| **OF** | [openfootball/football.json](https://github.com/openfootball/football.json) | 16 temporadas completas (2010-11 a 2025-26): 6,080 partidos, todos con marcador, sin duplicados. **Temporada 2026-27 parada el 20-sep: 50 de 380 marcadores** | Libre (CC0) | V |
| **FD** | [football-data.org](https://www.football-data.org/pricing), plan gratis | €0, 12 competiciones, 10 consultas/min, marcadores con retraso | Condicionada: atribución visible, una clave por aplicación | V, salvo límites de temporadas (PV) |
| **FD€** | football-data.org, planes pagados | Deep Data €29/mes (alineaciones, goles, tarjetas); estadísticas +€15/mes | Igual que FD; uso comercial no aclarado | V precio, PV uso |
| **AF** | [API-Football](https://www.api-football.com/pricing) | Su web me devolvió error 403. Un buscador confirma 100 consultas/día gratis, Pro a $19 con 7,500/día, y que apuestas y fantasy pueden exigir licencias adicionales | Por confirmar por escrito | PV campos, cobertura y temporadas |
| **OA** | [The Odds API](https://the-odds-api.com/terms-and-conditions.html) | 500 créditos/mes gratis; histórico desde $30/mes. Permite guardar, entrenar modelos y mostrar derivados, también comercialmente | Permitida si no se redistribuyen los datos | V |
| **SM** | [Sportmonks](https://www.sportmonks.com/football-api/plans-pricing) | Desde €29/mes (5 ligas); paquete xG desde €24/mes, con xG, xGoT, xPTS y npxG | Por confirmar | V precio, PV compatibilidad y uso |
| **EV** | Datos de eventos **con coordenadas** | No tenemos ninguno con licencia para el producto. StatsBomb Open Data sirve para practicar | Ninguna para el producto | V |
| **TR** | Tracking (posición de los 22 jugadores) | Solo proveedores enterprise | Ninguna | E |
| **P** | Cálculo propio | Depende de los datos de entrada | La de sus datos de entrada | n/a |

### 3.2 Cómo leer las tablas

- **Nivel:** Eq = equipo, Ju = jugador, Pa = partido.
- **Frecuencia:** post = tras cada partido, pre = antes del partido, día = diaria.
- **Dif.** (dificultad): B baja, M media, A alta.
- **Fase:** "—" = fuera del plan actual.
- **Campo exacto:** solo si lo vi en la documentación o en los datos. Un guion significa que no lo he verificado, no que no exista.
- Los campos de FD€ son los de su [documentación v4](https://docs.football-data.org/general/v4/match.html); su cobertura real sigue PV.

### A. Básicas

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Goles (equipo) | 1 | Eq | OF, FD | OF `score.ft`; FD `score.fullTime` | post | Libre / condic. | B | 1 | V |
| Goles (jugador) | 2 | Ju | FD€, AF | FD `goals.scorer` | post | Por confirmar | M | 6 | PV |
| Asistencias | 2 | Ju | FD€, AF | FD `goals.assist` | post | Por confirmar | M | 6 | PV |
| G+A | 2 | Ju | P | calculado | post | Por confirmar | B | 6 | PV |
| Goles/90 | 2 | Ju | P | requiere minutos | post | Por confirmar | M | 6 | PV |
| Tiros | 2 | Eq, Ju | FD€ (Eq), AF | FD `shots` | post | Por confirmar | B | 5-6 | PV |
| Tiros a puerta | 2 | Eq, Ju | FD€ (Eq), AF | FD `shots_on_goal` | post | Por confirmar | B | 5-6 | PV |
| Conversión | 2 | Eq, Ju | P | goles ÷ tiros | post | Por confirmar | B | 6 | PV |
| Posesión | 2 | Eq | FD€, AF | FD `ball_possession` | post | Por confirmar | B | 6 | PV |
| Corners | 2 | Eq | FD€, AF | FD `corner_kicks` | post | Por confirmar | B | 6 | PV |
| Faltas | 2 | Eq, Ju | FD€ (Eq), AF | FD `fouls` | post | Por confirmar | B | 6 | PV |
| Tarjetas | 2 | Eq, Ju | FD€, AF | FD `yellow_cards`, `red_cards`, `bookings` | post | Por confirmar | B | 6 | PV |
| Offsides | 2 | Eq | FD€, AF | FD `offsides` | post | Por confirmar | B | 6 | PV |
| Puntos por partido | 1 | Eq | P | desde `score` | post | Libre | B | 1 | V |
| Diferencia de gol | 1 | Eq | P | desde `score` | post | Libre | B | 1 | V |

### B. Tiro

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| xG | 2 | Eq, Ju | SM, AF; o modelo propio con EV | — | post | Por confirmar | M | 6 | PV |
| npxG | 2 | Eq, Ju | SM | — | post | Por confirmar | M | 6 | PV |
| xG por tiro | 2 | Eq, Ju | P | xG ÷ tiros | post | Por confirmar | B | 6 | PV |
| G−xG | 2 | Eq, Ju | P | goles − xG | post | Por confirmar | B | 6 | PV |
| xGOT/PSxG | 2 | Eq, Ju | SM | — | post | Por confirmar | A | 6 | PV |
| xGA | 2 | Eq | P | xG del rival | post | Por confirmar | B | 6 | PV |
| xGD | 2 | Eq | P | xG − xGA | post | Por confirmar | B | 6 | PV |
| xPts | 2 | Eq | P (exige xG **de cada tiro**), SM | — | post | Por confirmar | M | 6 | PV |
| Ocasiones claras creadas | 3 | Eq, Ju | Proveedor; definición subjetiva | — | post | Por confirmar | A | — | PV |
| Ocasiones claras falladas | 3 | Eq, Ju | Proveedor; definición subjetiva | — | post | Por confirmar | A | — | PV |

### C. Creación y pase

Casi todo este bloque exige eventos con coordenadas, que hoy no tenemos.

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| xA | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| xAG | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| Pases clave | 2 | Ju | AF | — | post | Por confirmar | B | 6 | PV |
| SCA | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| GCA | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| xGChain | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| xGBuildup | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| Pases progresivos | 2 | Eq, Ju | EV | — | post | Ninguna | A | — | PV |
| Pases al último tercio | 2 | Eq, Ju | EV | — | post | Ninguna | M | — | PV |
| Pases al área | 2 | Eq, Ju | EV | — | post | Ninguna | M | — | PV |
| Pases filtrados | 3 | Ju | EV con etiqueta, o TR | — | post | Ninguna | A | — | PV |
| xPass | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| Packing | 3 | Ju | TR | — | post | Ninguna | A | — | E |

### D. Valor de posesión

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| xT | 2 | Eq, Ju | EV | — | post | Ninguna | A | — | PV |
| VAEP | 2 | Eq, Ju | EV | — | post | Ninguna | A | — | PV |
| EPV | 3 | Eq, Ju | TR | — | post | Ninguna | A | — | E |

### E. Conducción y duelos

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Regates | 2 | Ju | AF | — | post | Por confirmar | B | 6 | PV |
| % de regates con éxito | 2 | Ju | P | éxitos ÷ intentos | post | Por confirmar | B | 6 | PV |
| Conducciones progresivas | 2 | Ju | EV | — | post | Ninguna | A | — | PV |
| Toques en el área | 2 | Eq, Ju | EV | — | post | Ninguna | M | — | PV |
| Pérdidas | 2 | Ju | EV | — | post | Ninguna | M | — | PV |
| Faltas recibidas | 2 | Ju | AF | — | post | Por confirmar | B | 6 | PV |
| Duelos terrestres | 2 | Ju | AF; puede venir sin separar | — | post | Por confirmar | M | 6 | PV |
| Duelos aéreos | 2 | Ju | EV | — | post | Ninguna | M | — | PV |

### F. Defensa y presión

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Entradas | 2 | Ju | AF | — | post | Por confirmar | B | 6 | PV |
| Intercepciones | 2 | Ju | AF | — | post | Por confirmar | B | 6 | PV |
| Despejes | 2 | Ju | EV | — | post | Ninguna | M | — | PV |
| Bloqueos | 2 | Ju | AF | — | post | Por confirmar | B | 6 | PV |
| Recuperaciones | 2 | Eq, Ju | EV | — | post | Ninguna | M | — | PV |
| PPDA | 2 | Eq | EV (exige zona de la acción) | — | post | Ninguna | M | — | PV |
| Presiones | 3 | Eq, Ju | Proveedor que las etiquete | — | post | Ninguna | A | — | PV |
| Contrapresiones | 3 | Eq, Ju | Proveedor que las etiquete | — | post | Ninguna | A | — | PV |
| Recuperaciones altas | 2 | Eq | EV | — | post | Ninguna | M | — | PV |
| Field tilt | 2 | Eq | EV | — | post | Ninguna | M | — | PV |

### G. Porteros

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Atajadas | 2 | Eq, Ju | FD€ (Eq), AF | FD `saves` | post | Por confirmar | B | 6 | PV |
| % de atajadas | 2 | Eq, Ju | P | atajadas ÷ tiros a puerta | post | Por confirmar | B | 6 | PV |
| Arcos en cero (equipo) | 1 | Eq | P | desde `score` | post | Libre | B | 1 | V |
| Arcos en cero (portero) | 2 | Ju | P con alineaciones | FD `lineup` | post | Por confirmar | M | 6 | PV |
| Goles evitados | 2 | Ju | P con PSxG; SM | — | post | Por confirmar | A | 6 | PV |
| Centros interceptados | 2 | Ju | EV | — | post | Ninguna | M | — | PV |
| Acciones fuera del área | 2 | Ju | EV | — | post | Ninguna | M | — | PV |

### H. Físicas y tracking

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Distancia | 3 | Eq, Ju | TR | — | post | Ninguna | A | — | E |
| Sprints | 3 | Ju | TR | — | post | Ninguna | A | — | E |
| Velocidad máxima | 3 | Ju | TR | — | post | Ninguna | A | — | E |
| Carreras sin balón | 3 | Ju | TR | — | post | Ninguna | A | — | E |
| Pitch control | 3 | Eq | TR | — | post | Ninguna | A | — | E |
| Compactación | 3 | Eq | TR | — | post | Ninguna | A | — | E |

No propongo proxies para este bloque: con marcadores y totales serían engañosos.

### I. Fuerza y contexto

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Elo propio | 1 | Eq | P con OF | desde `score.ft`, `date` | post | Libre | B | 2 | V |
| Ranking FIFA | 3 | Eq | FIFA; solo selecciones | — | — | PV | B | — (recortar) | PV |
| Índice tipo SPI | 1 | Eq | P (ataque y defensa de Poisson) | calculado | post | Libre | M | 2 | V |
| Valor de mercado | 3 | Ju | Sin fuente con licencia | — | — | Ninguna | A | — | PV |
| Cuotas históricas | 2 | Pa | OA pagado (desde jun-2020) | OA `outcomes.price` | instantáneas cada 5-10 min | Permitida | M | 5 | V |
| Cuotas prepartido 1X2 | 1 | Pa | OA | OA `h2h` | pre | Permitida | B | 1 (guardar) | V |
| Cuotas prepartido O/U 2.5 | 1 | Pa | OA | OA `totals`, `point` | pre | Permitida | B | 1 (guardar) | V campo, PV cobertura |
| Cuotas prepartido BTTS | 1 | Pa | OA, partido por partido | OA `btts` | pre | Permitida | B | 1 (guardar) | V campo, PV cobertura |
| Cuotas en vivo | 2 | Pa | OA | `h2h` | en vivo | Permitida | M | — | PV |
| Rating propio explicable | 1 | Eq | P | calculado | post | Libre | M | 3 | E |

### J. Contexto

| Métrica | Tier | Nivel | Fuente | Campo exacto | Frec. | Licencia | Dif. | Fase | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Días de descanso (solo liga) | 1 | Eq | P con OF | desde `date` | pre | Libre | B | 2 | V |
| Viajes | 1 | Eq | P con coordenadas de estadios | fuente por elegir | fija | PV | B | 5 | E |
| Lesiones | 2 | Ju | AF | — | día | Por confirmar | A | 5+ | PV |
| Suspensiones | 2 | Ju | AF, o P desde tarjetas | — | día | Por confirmar | A | 5+ | PV |
| Alineación confirmada | 2 | Ju | FD€, AF | FD `lineup`, `bench` | pre | Por confirmar | M | 5+ | PV |
| Cambio de entrenador | 2 | Eq | FD, AF | FD `coach` | día | Condicionada | M | 5 | PV |
| Árbitro | 2 | Pa | FD, AF | FD `referees` | pre | Condicionada | B | 5 | PV |
| Ascendidos | 1 | Eq | P con OF (hay Championship) | cambio de equipos | anual | Libre | B | 2 | V |
| Congestión de calendario | 2 | Eq | Copas y Europa: FD, AF | `utcDate` | pre | Condicionada | M | 5 | PV |

### 3.3 Conclusión de la matriz

- **El MVP completo sale solo de marcadores y fechas.** No necesita ninguna métrica de jugador.
- La mayoría de las métricas avanzadas de C, D y F está bloqueada por **licencia de datos**, no por dificultad de programación.
- El explorador de jugadores, incluido el filtro "npxG/90 y presiones" de tu ejemplo, exige pagar un proveedor. Presiones puede no estar disponible ni así.

### 3.4 Lo que encontré en los datos reales de openfootball

| Hallazgo | Consecuencia para la fase 1 |
|---|---|
| Temporada actual sin actualizar desde el 22-sep: 110 partidos ya disputados según el calendario, sin marcador | Hace falta FD para el presente |
| 56 nombres para 42 clubes ("Manchester City" y "Manchester City FC") | La tabla de equivalencias hace falta incluso con una sola fuente |
| En 2025-26 y 2026-27, los 0-0 vienen como `[0,0]` y el resto como `{ft, ht}` | Un lector ingenuo perdería justo los 0-0 y sesgaría el modelo de goles |
| Faltan 381 marcadores al descanso antes de 2025-26; todos son partidos 0-0 | Se pueden deducir: 0-0 al final implica 0-0 al descanso |
| Hay correcciones de fechas antiguas este mismo mes | Fijar el commit usado para que el informe sea reproducible |
| Victoria local: 37.9% a 49.2% según temporada. Over 2.5: 48.4% a 64.7% | La liga cambia; hay que dar más peso a lo reciente |

Falta contrastar una muestra de marcadores con una fuente independiente. Es la primera tarea de calidad de la fase 1.

### 3.5 Consumo de cuotas (E)

The Odds API cobra mercados × regiones por consulta, y una consulta de 1X2 y O/U cubre toda la liga. BTTS se pide partido por partido.

- Una jornada con 6 horarios: 6 × 2 créditos en T-24 h, 6 × 2 en T-1 h y 10 × 2 de BTTS = **44 créditos**.
- Con 5 jornadas en un mes: 220 de los 500 gratuitos. Cabe, usando una sola región.
- No cabe si se añaden más ligas o regiones sin recortar capturas.

---

## 4. Crítica honesta

### Los 5 mayores riesgos

1. **La fuente principal no sirve para operar en vivo.** openfootball es excelente para historia y está parada en la temporada actual. *Solución:* OF para entrenar, FD para el presente, y OF como relleno definitivo cuando se actualice. Los términos de FD limitan el uso de sus datos si cancelas la cuenta, así que conviene no depender solo de ella.
2. **El producto "+EV" no tiene cobro viable hoy.** Las políticas revisadas prohíben o restringen las apuestas (ver 5). *Solución:* construir la versión de análisis y no diseñar nada que dependa del SaaS.
3. **Es difícil demostrar una ventaja.** Con cuotas cercanas a 2.0, el ROI de 200 apuestas tiene un error típico de unos 7 puntos. Confirmar una ventaja real del 3% exige unas 4,300 apuestas (E). Los 200 partidos de la puerta A → B demuestran disciplina, **no rentabilidad**. *Solución:* vender calibración y transparencia, y usar CLV como señal más rápida.
4. **El alcance es de un equipo, no de una persona.** Fantasy, explorador y SaaS son tres productos más. *Solución:* considerar terminado el proyecto al cerrar la fase 4.
5. **El calendario aprieta.** Quedan unos 220 partidos de esta temporada y cada semana de construcción resta. Es probable que no llegues a 200 pronósticos en vivo antes de mayo (E). *Solución:* registrar predicciones en cuanto el modelo base pase las pruebas, aunque la web no exista. No esperar a la fase 4.

### Qué recortar

| Recorte | Motivo |
|---|---|
| Ranking FIFA | Es de selecciones; no aplica a la Premier League |
| Bloque H, EPV y packing | Exigen tracking |
| Valor de mercado | No hay fuente con licencia |
| Kelly y etiqueta +EV en público | Riesgo legal y de cobro, sin ventaja demostrada |
| Cuotas en vivo | Consumen créditos y no ayudan al modelo prepartido |
| Fantasy | Mantener solo el diseño breve de la Parte 0C |

### A quién sirve cada métrica

| Usuario | Métricas útiles | Poco útiles |
|---|---|---|
| **Apostador** | Probabilidad calibrada, cuota sin margen, CLV, Elo, ataque y defensa, xG y xGA de equipo, bajas, descanso | Radares, regates, xGChain, percentiles por posición |
| **Scout** | Métricas por 90, percentiles por posición, npxG, xA, progresión, duelos, edad y minutos | Cuotas, CLV, BTTS, matriz de marcadores |

Son dos productos distintos. **Primer usuario, decidido por el dueño: la persona que apuesta y busca datos para decidir por su cuenta.** El MVP ya le sirve, porque sus métricas principales salen de datos gratuitos. Yo había recomendado al aficionado analítico; queda como segundo usuario.

---

## 5. Licencias y pagos

### 5.1 Datos

| Fuente | Portafolio | Comercial |
|---|---|---|
| openfootball | Sí | Sí (CC0) |
| football-data.org | Sí, con el texto "Football data provided by the Football-Data.org API" | Sus términos no lo tratan; pedir confirmación |
| The Odds API | Sí, sin redistribuir | Sí, si los datos no son el producto principal |
| API-Football | No la necesitamos en el MVP | Solo con respuesta escrita |
| football-data.co.uk | Solo contraste personal y manual. [Su página](https://www.football-data.co.uk/data.php) excluye productos comerciales o de entrenamiento con bots, scrapers o IA | **No** |
| StatsBomb Open Data | Practicar, con atribución y logo; falta leer `LICENSE.pdf` | No, hasta aclararlo |

### 5.2 Pagos desde Honduras

| Pasarela | ¿Honduras? | ¿Apuestas? | Conclusión |
|---|---|---|---|
| [Stripe](https://stripe.com/legal/restricted-businesses) | No aparece en [su lista de países](https://stripe.com/global) (V) | Prohíbe pronósticos con premio monetario o material (V) | Descartada sin empresa en un país admitido |
| [Paddle](https://www.paddle.com/help/start/intro-to-paddle/what-am-i-not-allowed-to-sell-on-paddle) | PV | Prohíbe productos relacionados con apuestas y ligas de fantasy (V, política del 13-abr-2026) | No para +EV; consultar solo análisis |
| [Lemon Squeezy](https://docs.lemonsqueezy.com/help/getting-started/prohibited-products) | PV | Incluye el juego entre productos prohibidos (V) | Consultar solo análisis |
| [Polar](https://polar.sh/docs/merchant-of-record/supported-countries) | No aparece en su lista de cobros (V) | Lista las apuestas como categoría restringida (buscador, PV) | Descartada |
| [Dodo Payments](https://docs.dodopayments.com/miscellaneous/merchant-acceptance) | **Sí**, en [países aceptados](https://docs.dodopayments.com/miscellaneous/accepted-countries-and-territories) (V) | Prohíbe apuestas y fantasy con premios en dinero (V) | **Primera a consultar, versión de análisis** |
| PayPal | PV | No pude leer su política | Revisar tú |

### 5.3 Con o sin herramientas de apuestas

| | Con +EV y Kelly | Solo analítica |
|---|---|---|
| Aprobación de una pasarela | Baja (E) | Media; depende de respuesta escrita (E) |
| Disposición a pagar | Mayor (E) | Menor (E) |
| Carga legal | Alta: edad, países, avisos | Media: datos y privacidad |
| Valor para el CV | Similar | Similar |

**Recomendación:** solo analítica, dirigida a quien apuesta:

- **Sí:** probabilidades, cuota justa del modelo (`1 ÷ probabilidad`), estadísticas, comparación con el mercado e historial de aciertos y fallos.
- **No:** aceptar apuestas, enlaces a casas, "apuesta a esto", etiqueta +EV ni Kelly.

El usuario compara la cuota justa con la de su casa y decide. No aceptar apuestas reduce la carga legal, pero no garantiza el cobro: Paddle, por ejemplo, prohíbe "productos relacionados con apuestas", y una web para apostadores podría entrar ahí. Por eso el correo a las pasarelas dice con claridad que algunos usuarios apostarán con esta información. Se mantienen el aviso de +18 y los enlaces de ayuda.

No tengo datos para estimar ingresos; eso saldrá de las 10 entrevistas de la puerta A → B.

### 5.4 Borradores de correo

En inglés, porque los reciben equipos internacionales. **No envié ninguno.** El de football-data.org es útil ya; los otros dos pueden esperar al modo comercial.

**A football-data.org**

> Subject: Permitted use on the free tier
>
> Hello,
>
> I am a student building a free, non-commercial football analytics portfolio website. I would like to use the free tier for Premier League fixtures and results, with the attribution your terms require. Could you confirm:
>
> 1. May I store fixtures and results in my own database and display them publicly?
> 2. May I use them to train and evaluate a statistical model, and publish its predictions?
> 3. If I later close my account, may I keep my published predictions and the final scores needed to evaluate them?
> 4. What would I need if the site became a paid product?
>
> Thank you,
> [NOMBRE]

**A API-Football**

> Subject: Licensing question before subscribing
>
> Hello,
>
> I am evaluating API-Football for a football analytics website. It would store your data in a private database, compute our own statistics and match probabilities, and show those results to users. It would not resell or expose your raw data, and it would not accept bets.
>
> 1. Is this permitted on a paid plan, both as a free site and as a paid subscription?
> 2. Does showing match probabilities, or comparing them with bookmaker odds, count as betting use that needs additional licences? From whom?
> 3. Would a free-to-play fantasy game without prizes need additional licences?
> 4. May we train statistical models on the data and keep it after cancelling?
> 5. Which Premier League seasons include expected goals, lineups and injuries, and which are available on the free plan?
> 6. What rights apply to team logos and player photos?
>
> Thank you,
> [NOMBRE]

**A las pasarelas (Dodo Payments primero)**

> Subject: Pre-approval request: football analytics subscription
>
> Hello,
>
> I am an individual developer based in Honduras. Before integrating, I would like written confirmation that you can support my product.
>
> It is a subscription website with football statistics and match probabilities (win/draw/loss, total goals, both teams to score) from our own statistical model, with a public record of past accuracy. We do not accept bets, hold user funds, offer prizes, sell tips as guaranteed outcomes, or have bookmaker affiliations. Some users may use the information for betting decisions.
>
> 1. Is this product acceptable under your policy?
> 2. Would the answer change if we also displayed bookmaker odds, or estimated the expected value of a bet?
> 3. Would a free fantasy league without entry fees or prizes be acceptable?
> 4. Can you pay out to an individual in Honduras, and by which method?
>
> Thank you,
> [NOMBRE]

---

## 6. Referencias de GitHub y Kaggle

Licencias y versiones comprobadas en la API de GitHub y en PyPI el 21-dic-2026. Que un proyecto esté activo no significa que haya revisado su código; eso se hace antes de instalarlo.

| Recurso | Licencia | Estado | Decisión | Motivo |
|---|---|---|---|---|
| [openfootball/football.json](https://github.com/openfootball/football.json) | CC0 | Historia completa; temporada actual parada | **Usar** (historia) | JSON fácil de leer |
| [openfootball/england](https://github.com/openfootball/england) | CC0 | Activo; 55 marcadores de 2026-27 | **Contraste** | Texto; algo más al día, pero incompleto |
| [penaltyblog](https://github.com/martineastwood/penaltyblog) | MIT (confirmada en la versión actual) | v1.14.0, 18-dic-2026 | **Usar para comparar** | Primero tu Poisson, luego esta librería |
| [shin](https://github.com/mberk/shin) | MIT | v0.2.2, oct-2025 | **Usar en fase 5** | Pequeña y específica |
| [goto_conversion](https://github.com/gotoConversion/goto_conversion) | MIT | v4.0.3, may-2026 | **Aplazar** | Solo si Shin y el método proporcional difieren de forma relevante |
| [sports-betting](https://github.com/georgedouzas/sports-betting) | MIT | v0.15.1, jul-2026; no admite Python 3.14 | **Aprender la idea** | Un backtest propio se explica mejor en una entrevista |
| [mplsoccer](https://github.com/andrewRowlinson/mplsoccer) | MIT | v1.8.2, dic-2026 | **Descartar en el MVP** | No hay coordenadas que dibujar |
| [kloppy](https://github.com/PySport/kloppy) | BSD-3 | v3.19.1, oct-2026 | **Aplazar a fase 6+** | Es para eventos y tracking |
| [socceraction](https://github.com/ML-KULeuven/socceraction) | MIT | Última versión de ago-2024; exige Python < 3.13 | **Aprender la idea** | Ataría el proyecto a un Python antiguo |
| [statsbombpy](https://github.com/hudl/statsbombpy) | **Sin licencia de código visible** en GitHub ni PyPI | v1.22.0, jul-2026; ahora en `hudl/` | **No copiar código** | Los datos se pueden leer como JSON |
| [StatsBomb open-data](https://github.com/hudl/open-data) | Acuerdo propio | Ahora en `hudl/` | **Aprendizaje aparte** | Fuera del producto |
| [soccerdata](https://github.com/probberechts/soccerdata) | Apache-2.0 | Activo, oct-2026 | **Solo leer** | Scraper: su licencia no cubre los datos |
| [Open International Soccer Database](https://doi.org/10.17605/OSF.IO/KQCYE) | CC0 (buscador) | 216,743 partidos en la v1.0 | **Opcional en fase 2** | Probar el modelo con más ligas |
| [Kaggle: European Soccer Database](https://www.kaggle.com/datasets/hugomathien/soccer) | ODbL según una copia; PV en Kaggle | Histórico | **Solo practicar SQL** | Incluye datos de terceros de origen dudoso |

---

## 7. Cierre

### Decisiones tomadas (las puedes revertir)

- Entrenar con openfootball y operar con football-data.org.
- Reservar **2025-26** como prueba final, usada una sola vez. 2026-27 es la temporada en vivo.
- Usar la Championship como información inicial de los ascendidos.
- Dejar API-Football fuera del MVP.
- Empezar a registrar predicciones al cerrar la fase 2, sin esperar a la web.

El registro está en `docs/decisiones.md`.

### Por verificar

| Punto | Quién | Cuándo |
|---|---|---|
| Precios, temporadas gratis, campos y términos de API-Football (me bloqueó con 403) | Tú, en el navegador | Antes de la fase 5 |
| Temporadas y campos del plan gratis de football-data.org | Yo, cuando configures la clave | Fase 1 |
| Cobertura de O/U 2.5 y BTTS para la Premier en The Odds API | Yo, cuando configures la clave | Fase 1 |
| Licencia en la página de Kaggle y `LICENSE.pdf` de StatsBomb | Tú o yo | Solo si se usan |
| Puntualidad de las tareas programadas de GitHub Actions para T-1 h | Yo | Parte 0B |
| Política de PayPal y respuesta escrita de Dodo Payments | Tú | Antes de la fase 6 |

**Necesita un abogado:** contenido de apuestas por país, derechos sobre datos y nombres de jugadores, y venta de suscripciones desde Honduras.

### Qué necesito de ti

1. Respuestas a las 5 preguntas de la sección 2 ("acepto todas" sirve, más tus horas).
2. Tu "aprobado" para pasar a la Parte 0B.
