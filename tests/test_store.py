from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest

from futbol import store, teams
from futbol.model import Match

KICKOFF = datetime(2026, 12, 26, 15, 0, tzinfo=UTC)
SCHEDULED = Match("PL", "2026-27", 18, "Arsenal FC", "Everton FC", KICKOFF, "time", "scheduled")
FINISHED = replace(SCHEDULED, status="finished", home_goals=2, away_goals=1, home_goals_ht=1,
                   away_goals_ht=0, result_available_at=KICKOFF + timedelta(hours=2))


@pytest.fixture(autouse=True)
def aliases(conn):
    teams.sync_aliases(conn)


def rows(conn):
    return conn.execute("select kickoff_at, status, home_goals, away_goals from matches").fetchall()


def changes(conn):
    return conn.execute(
        "select field, old_value, new_value, applied from internal.match_changes order by field"
    ).fetchall()


def test_cargar_dos_veces_da_las_mismas_filas(conn):
    assert store.save_matches(conn, [FINISHED], "openfootball").inserted == 1
    before = conn.execute("select * from matches").fetchall()
    result = store.save_matches(conn, [FINISHED], "openfootball")
    assert (result.inserted, result.updated) == (0, 0)
    assert conn.execute("select * from matches").fetchall() == before
    assert changes(conn) == []


def test_aplazado_se_mueve_sin_duplicarse(conn):
    store.save_matches(conn, [SCHEDULED], "football-data")
    later = KICKOFF + timedelta(days=30)
    result = store.save_matches(conn, [replace(SCHEDULED, kickoff_at=later)], "football-data")
    assert result.updated == 1
    assert rows(conn) == [(later, "scheduled", None, None)]
    assert [c[0] for c in changes(conn)] == ["kickoff_at"]


def test_llega_el_resultado(conn):
    store.save_matches(conn, [SCHEDULED], "football-data")
    store.save_matches(conn, [FINISHED], "football-data")
    assert rows(conn) == [(KICKOFF, "finished", 2, 1)]


def test_correccion_de_la_misma_fuente_se_aplica_y_se_registra(conn):
    store.save_matches(conn, [FINISHED], "football-data")
    store.save_matches(conn, [replace(FINISHED, away_goals=2)], "football-data")
    assert rows(conn)[0][2:] == (2, 2)
    assert changes(conn) == [("away_goals", "1", "2", True)]


def test_una_correccion_no_adelanta_la_disponibilidad(conn):
    store.save_matches(conn, [FINISHED], "football-data")
    late = FINISHED.result_available_at + timedelta(days=2)
    store.save_matches(conn, [replace(FINISHED, result_available_at=late)], "football-data")
    [(saved,)] = conn.execute("select result_available_at from matches").fetchall()
    assert saved == FINISHED.result_available_at


def test_dos_fuentes_en_desacuerdo_no_sobrescriben(conn):
    store.save_matches(conn, [FINISHED], "openfootball")
    other = replace(FINISHED, away_goals=3)
    result = store.save_matches(conn, [other], "football-data")
    store.save_matches(conn, [other], "football-data")
    assert (result.updated, result.conflicts) == (0, 1)
    assert rows(conn)[0][2:] == (2, 1)
    assert changes(conn) == [("away_goals", "1", "3", False)]


def test_un_terminado_no_vuelve_a_programado(conn):
    store.save_matches(conn, [FINISHED], "openfootball")
    store.save_matches(conn, [SCHEDULED], "football-data")
    assert rows(conn) == [(KICKOFF, "finished", 2, 1)]


def test_equipo_desconocido_no_guarda_nada(conn):
    with pytest.raises(teams.UnknownTeams):
        store.save_matches(conn, [FINISHED, replace(FINISHED, home="Nadie")], "openfootball")
    assert rows(conn) == []


def test_contraste_detecta_diferencias_sin_modificar(conn):
    store.save_matches(conn, [FINISHED], "football-data")
    checked, differences = store.compare_scores(
        conn, [replace(FINISHED, home_goals=3), SCHEDULED], "openfootball")
    assert (checked, len(differences)) == (1, 1)
    assert rows(conn)[0][2:] == (2, 1)
