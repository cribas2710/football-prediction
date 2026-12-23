from datetime import timedelta

import pytest
from test_live import FIXTURE, KICKOFF, played

from futbol import publish, store, teams


@pytest.fixture
def saved(conn):
    teams.sync_aliases(conn)
    store.save_matches(conn, [
        played("Arsenal", "Chelsea", 30, (3, 0)), played("Everton", "Chelsea", 20, (0, 1)), FIXTURE
    ], "football-data")
    return conn


def rows(conn):
    return conn.execute(
        "select h.name, f.kind, p_home, p_home + p_draw + p_away from forecasts f"
        " join matches m on m.id = f.match_id join teams h on h.id = m.home_team_id"
        " order by m.kickoff_at").fetchall()


def test_publica_futuros_y_repite_terminados(saved):
    assert publish.publish(saved, KICKOFF - timedelta(days=5), "2026-27") == 3
    assert [(r[0], r[1]) for r in rows(saved)] == [
        ("Arsenal", "replay"), ("Everton", "replay"), ("Arsenal", "preview")]
    assert all(r[3] == pytest.approx(1) for r in rows(saved))


def test_el_replay_no_usa_el_resultado_del_propio_partido(saved):
    """El primer partido se calcula sin datos: el 3-0 no puede inflar al Arsenal."""
    publish.publish(saved, KICKOFF - timedelta(days=5), "2026-27")
    first, _, future = rows(saved)
    assert future[2] > first[2]


def test_publicar_dos_veces_sustituye(saved):
    for _ in range(2):
        publish.publish(saved, KICKOFF - timedelta(days=5), "2026-27")
    assert len(rows(saved)) == 3
    assert saved.execute("select count(*) from match_predictions").fetchone() == (0,)


def elo(conn):
    return dict(conn.execute(
        "select t.name, elo from team_ratings r join teams t on t.id = r.team_id"))


def test_el_elo_ordena_por_resultados_y_se_sustituye(saved):
    for _ in range(2):
        publish.publish(saved, KICKOFF - timedelta(days=5), "2026-27")
    ratings = elo(saved)
    assert ratings.keys() == {"Arsenal", "Chelsea", "Everton"}
    assert ratings["Arsenal"] > 1500 > ratings["Everton"]


def test_el_elo_existe_antes_del_primer_resultado(saved):
    publish.publish(saved, KICKOFF - timedelta(days=60), "2026-27")
    assert set(elo(saved).values()) == {1500}
