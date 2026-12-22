from dataclasses import replace
from datetime import UTC, datetime, timedelta
from itertools import permutations

import pytest

from futbol import quality, store, teams
from futbol.model import Match

START = datetime(2024, 8, 17, 14, 0, tzinfo=UTC)


def full_season():
    names = sorted(set(teams.load_aliases().values()))[:20]
    return [
        Match("PL", "2024-25", 1 + i // 10, home, away, START, "time", "finished",
              i % 3, 0, 0, 0, START + timedelta(days=1))
        for i, (home, away) in enumerate(permutations(names, 2))
    ]


@pytest.fixture(autouse=True)
def aliases(conn):
    teams.sync_aliases(conn)


def failed(conn, now=START + timedelta(days=400)):
    return {c.name for c in quality.check(conn, now) if not c.passed}


def test_temporada_completa_pasa(conn):
    store.save_matches(conn, full_season(), "openfootball")
    assert failed(conn) == set()


def test_falta_un_partido(conn):
    store.save_matches(conn, full_season()[:-1], "openfootball")
    assert "partidos PL 2024-25" in failed(conn)


def test_temporada_sin_ceros_a_ceros_es_sospechosa(conn):
    season = [m for m in full_season() if m.home_goals]
    store.save_matches(conn, season, "openfootball")
    assert "empates 0-0 PL 2024-25" in failed(conn)


def test_partido_antiguo_sin_resultado(conn):
    m = Match("PL", "2026-27", 1, "Arsenal", "Everton", START, "time", "scheduled")
    store.save_matches(conn, [m], "football-data")
    assert "resultados al dia" not in failed(conn, START + timedelta(days=1))
    assert "resultados al dia" in failed(conn, START + timedelta(days=3))


def test_contradiccion_entre_fuentes(conn):
    [m] = full_season()[:1]
    store.save_matches(conn, [m], "openfootball")
    store.save_matches(conn, [replace(m, home_goals=9)], "football-data")
    assert "fuentes de acuerdo" in failed(conn)


def test_equipo_pendiente_de_revision(conn):
    teams.known(conn, "the-odds-api", {"Equipo Nuevo"})
    assert "equipos identificados" in failed(conn)
