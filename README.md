# Fútbol predictivo

Estadísticas y probabilidades de la Premier League, en español y con un historial verificable.
No es una casa de apuestas ni recomienda apostar.

**Estado:** fase 2 (modelo base). Los datos ya se actualizan solos y los
primeros modelos están [evaluados](docs/fase-2/modelo-base.md). El plan completo está en [RESUMEN.md](RESUMEN.md) y cada decisión en
[docs/decisiones.md](docs/decisiones.md).

## Cómo funciona hoy

1. `futbol history` carga 16 temporadas de Premier League y 14 de Championship desde openfootball.
2. `futbol sync` actualiza la temporada actual con football-data.org, cada día.
3. `futbol odds` guarda cuotas unas 24 horas antes y en la última hora de cada partido.
4. `futbol predict` guarda las predicciones en esos mismos dos momentos; después no se pueden editar.
5. `futbol check` ejecuta los controles de calidad; si uno falla, la tarea falla y GitHub avisa.

Repetir una carga no duplica nada. Un nombre de equipo desconocido nunca se adivina: se añade a
mano en [data/team_aliases.csv](data/team_aliases.csv). Si dos fuentes dan marcadores distintos,
el dato no se cambia y el control avisa.

## Uso local

Requiere Python 3.12.

```
py -3.12 -m venv .venv
.venv\Scripts\pip install -e ".[dev]"
copy .env.example .env     # y rellena las claves
.venv\Scripts\futbol keys  # comprueba que existen, sin mostrarlas
.venv\Scripts\futbol migrate
.venv\Scripts\futbol history
```

Pruebas: `.venv\Scripts\pytest`. Usan un PostgreSQL real y temporal, nunca Supabase.

## Datos

- [openfootball](https://github.com/openfootball/football.json) (CC0).
- Football data provided by the [Football-Data.org](https://www.football-data.org/) API.
- Cuotas de The Odds API: se guardan en privado y no se publican.
