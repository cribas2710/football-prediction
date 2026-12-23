import argparse
import os
import sys
from datetime import UTC, datetime
from urllib.parse import urlsplit

import httpx
import psycopg
from dotenv import load_dotenv

from futbol import (
    db,
    football_data,
    http,
    odds,
    openfootball,
    photos,
    pitchapi,
    player_stats,
    players,
    profiles,
    quality,
    store,
    team_stats,
    teams,
)

KEYS = ("DATABASE_URL", "FOOTBALL_DATA_TOKEN", "ODDS_API_KEY", "PITCHAPI_API_KEY")


class ConfigError(RuntimeError):
    pass


def secret(name: str) -> str:
    if value := os.environ.get(name, "").strip():
        return value
    raise ConfigError(f"Falta {name} en .env o en los secretos de GitHub")


def database_url() -> str:
    url = secret("DATABASE_URL")
    try:
        parts = urlsplit(url)
        valid = parts.scheme in ("postgresql", "postgres") and parts.hostname and (parts.port or 1)
    except ValueError:
        valid = False
    if not valid:
        raise ConfigError(
            "DATABASE_URL no es una direccion de PostgreSQL. Copia la de Supabase > Connect >"
            " Session pooler, que empieza por postgresql://"
        )
    return url


def current_season(now: datetime) -> str:
    start = now.year if now.month >= 7 else now.year - 1
    return f"{start}-{(start + 1) % 100:02}"


def read_openfootball(client: httpx.Client):
    return lambda path: http.get(client, openfootball.BASE_URL + path).json()


def cmd_history(conn, client, now, run) -> None:
    result = store.save_matches(
        conn, openfootball.load_history(read_openfootball(client)), "openfootball"
    )
    run.rows = result.inserted + result.updated
    print(result)


def cmd_sync(conn, client, now, run) -> None:
    season = current_season(now)
    data = football_data.fetch(client, secret("FOOTBALL_DATA_TOKEN"), season)
    result = store.save_matches(conn, football_data.parse(data, season, now), "football-data")
    run.rows = result.inserted + result.updated
    print(result)


def cmd_check(conn, client, now, run) -> None:
    checks = quality.check(conn, now)
    quality.save(conn, run.id, checks)
    failed = [c for c in checks if not c.passed]
    print(f"{len(checks) - len(failed)} de {len(checks)} controles correctos")
    for c in failed:
        print(f"FALLO {c.name}: {c.detail}")
    if failed:
        raise SystemExit(1)


def cmd_compare(conn, client, now, run) -> None:
    season = "2026-27"
    matches = openfootball.parse(read_openfootball(client)(f"{season}/en.1.json"), "PL", season)
    checked, differences = store.compare_scores(conn, matches, "openfootball")
    print(f"{checked} marcadores contrastados, {len(differences)} diferencias")
    for line in differences:
        print(line)


def cmd_predict(conn, client, now, run) -> None:
    from futbol import live  # numpy y scipy solo hacen falta aqui

    run.rows = live.predict(conn, now, os.environ.get("GITHUB_SHA"))
    print(f"{run.rows} predicciones guardadas")


def cmd_publish(conn, client, now, run) -> None:
    from futbol import publish

    run.rows = publish.publish(conn, now, current_season(now))
    print(f"{run.rows} partidos con probabilidades para la web")


def cmd_players(conn, client, now, run) -> None:
    token = secret("FOOTBALL_DATA_TOKEN")
    data = players.parse(*players.fetch(client, token, current_season(now)))
    run.rows = players.save(data, now)
    print(f"{run.rows} goleadores y {len(data['squads'])} plantillas en {players.FILE.name}")


def cmd_photos(conn, client, now, run) -> None:
    run.rows, missing = photos.update(client)
    print(f"{run.rows} fotos con licencia libre. Sin foto: {', '.join(missing) or 'ninguno'}")


def cmd_stats(conn, client, now, run) -> None:
    season = current_season(now)
    data = player_stats.fetch(client, season)
    result = player_stats.save(conn, data, season, player_stats.load_known(), now)
    run.rows = result.players
    print(f"{result.players} jugadores en {result.matches} partidos")
    print(f"Partidos que no cuadran con los nuestros: {', '.join(result.skipped) or 'ninguno'}")
    print(f"Sin ficha de football-data.org: {', '.join(result.unknown) or 'ninguno'}")


def cmd_team_stats(conn, client, now, run) -> None:
    run.rows, late = 0, 0
    for season in team_stats.pending(conn, current_season(now)):
        result = team_stats.save(conn, team_stats.fetch(client, season), season, now)
        run.rows += result.matches
        late += result.late
        print(f"{season}: xG de {result.matches} partidos; no cuadran {len(result.skipped)}")
    if late:
        raise SystemExit(f"Faltan los xG de {late} partidos de hace mas de una semana")


def cmd_metrics(conn, client, now, run) -> None:
    result = pitchapi.load(conn, client, secret("PITCHAPI_API_KEY"), current_season(now), now)
    run.rows = result.loaded
    print(f"Datos de {result.loaded} partidos nuevos o recientes")
    print(f"Sin datos o que no cuadran: {', '.join(result.skipped) or 'ninguno'}")
    print(f"Jugadores sin identificar: {', '.join(result.unknown) or 'ninguno'}")
    if result.late:
        raise SystemExit(f"Faltan los datos de {result.late} partidos de hace mas de dos dias")


def cmd_profiles(conn, client, now, run) -> None:
    run.rows, missing = profiles.update(client)
    print(f"{run.rows} fichas de Wikidata. Sin ficha: {', '.join(missing) or 'ninguno'}")


def cmd_odds(conn, client, now, run, manual: bool = False) -> None:
    run.rows = odds.capture(conn, client, secret("ODDS_API_KEY"), now, manual)
    print(f"{run.rows} precios guardados")


def cmd_odds_now(conn, client, now, run) -> None:
    cmd_odds(conn, client, now, run, manual=True)


COMMANDS = {
    "history": (cmd_history, "carga las temporadas de openfootball"),
    "sync": (cmd_sync, "actualiza la temporada actual con football-data.org"),
    "check": (cmd_check, "ejecuta los controles de calidad"),
    "compare": (cmd_compare, "contrasta marcadores entre las dos fuentes"),
    "predict": (cmd_predict, "guarda las predicciones de los partidos en ventana"),
    "publish": (cmd_publish, "recalcula las probabilidades que muestra la web"),
    "players": (cmd_players, "actualiza goleadores y plantillas de la web"),
    "photos": (cmd_photos, "descarga fotos con licencia libre de los goleadores"),
    "stats": (cmd_stats, "actualiza las estadisticas avanzadas de jugador"),
    "team-stats": (cmd_team_stats, "guarda en privado el xG por equipo para el modelo en prueba"),
    "metrics": (cmd_metrics, "actualiza metricas de equipo, tiros y alineaciones (PitchAPI)"),
    "profiles": (cmd_profiles, "actualiza edad, altura y pais de los goleadores (Wikidata)"),
    "odds": (cmd_odds, "captura las cuotas de los partidos en ventana"),
    "odds-now": (cmd_odds_now, "captura las cuotas de la proxima jornada (unos 12 creditos)"),
}


def main() -> None:
    parser = argparse.ArgumentParser(prog="futbol")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("keys", help="comprueba que las claves existen, sin mostrarlas")
    sub.add_parser("migrate", help="crea o actualiza las tablas")
    for name, (_, text) in COMMANDS.items():
        sub.add_parser(name, help=text)
    command = parser.parse_args().command
    load_dotenv(db.ROOT / ".env")
    try:
        run_command(command)
    except (ConfigError, http.ApiError, odds.BudgetExceeded, teams.UnknownTeams) as error:
        sys.exit(f"Error: {error}")
    except psycopg.OperationalError as error:
        # El mensaje completo incluye servidor y usuario, y los registros de CI son publicos.
        sys.exit(f"Error de base de datos: {type(error).__name__}")


def run_command(command: str) -> None:
    if command == "keys":
        for name in KEYS:
            print(f"{name}: {'configurada' if os.environ.get(name, '').strip() else 'FALTA'}")
        return
    # prepare_threshold=None: compatible con los poolers de Supabase.
    with psycopg.connect(database_url(), autocommit=True, prepare_threshold=None) as conn:
        if command == "migrate":
            print(db.migrate(conn) or "Nada pendiente")
            teams.sync_aliases(conn)
            return
        with httpx.Client(timeout=30) as client, db.pipeline_run(conn, command) as run:
            COMMANDS[command][0](conn, client, datetime.now(UTC), run)


if __name__ == "__main__":
    main()
