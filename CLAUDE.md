# Fútbol predictivo

Lee `RESUMEN.md` (estado y pendientes) y `docs/decisiones.md`. Diseño en `docs/fase-0/0B-diseno-tecnico.md`.

- Comandos: `.venv/Scripts/futbol --help`, `.venv/Scripts/python -m pytest -q`, `.venv/Scripts/ruff check src tests`.
- `OPENFOOTBALL_DIR` apunta a un clon de openfootball/football.json en el commit de `openfootball.py`; sin él se omiten las pruebas con datos reales.
- El repositorio y los registros de Actions son públicos: nada de claves, URLs con parámetros ni cuotas en la salida.
- No edites una migración ya aplicada; crea otra en `db/migrations`.
- Dato ausente = `NULL`, nunca 0. Fechas en UTC.
- 2025-26 es la prueba final del modelo: no la uses para elegir nada.
- Documentación y textos en español claro; el dueño está aprendiendo.
