from dataclasses import replace
from datetime import UTC, datetime, timedelta

import psycopg
import pytest

from futbol import live, store, teams
from futbol.model import Match

# La base rechaza predicciones tardias segun su propio reloj: el partido debe ser futuro.
KICKOFF = datetime.now(UTC).replace(microsecond=0) + timedelta(hours=24)
FIXTURE = Match("PL", "2026-27", 18, "Arsenal", "Everton", KICKOFF, "time", "scheduled")


def played(home, away, days_ago, goals):
    kickoff = KICKOFF - timedelta(days=days_ago)
    return Match("PL", "2026-27", 1, home, away, kickoff, "time", "finished", *goals, 0, 0,
                 kickoff + timedelta(hours=10))


@pytest.fixture
def saved(conn):
    teams.sync_aliases(conn)
    store.save_matches(conn, [
        played("Arsenal", "Chelsea", 30, (3, 0)), played("Everton", "Chelsea", 20, (0, 1)), FIXTURE
    ], "football-data")
    return conn


def predictions(conn):
    return conn.execute(
        "select v.name, p.cutoff, p.p_home, p.p_draw, p.p_away, p.p_over25, p.score_matrix"
        " from match_predictions p join model_versions v on v.id = p.model_version_id"
        " order by v.name, p.id").fetchall()


NOW = KICKOFF - timedelta(hours=24)


def test_guarda_una_prediccion_por_modelo(saved):
    assert live.predict(saved, NOW, "abc") == 4
    rows = predictions(saved)
    assert [(r[0], r[1]) for r in rows] == [
        ("elo", "T-24h"), ("ingenua", "T-24h"), ("poisson", "T-24h"), ("poisson-xg", "T-24h")]
    for row in rows:
        assert float(sum(row[2:5])) == pytest.approx(1)
    assert rows[0][5] is None  # Elo no da goles
    assert len(rows[2][6]) == 11


def test_no_repite_dentro_de_la_misma_ventana(saved):
    live.predict(saved, NOW, "abc")
    assert live.predict(saved, NOW + timedelta(hours=1), "abc") == 0


def test_fuera_de_ventana_no_predice(saved):
    assert live.predict(saved, NOW + timedelta(hours=10), "abc") == 0


def test_aplazado_dentro_de_la_ventana_recibe_otra(saved):
    live.predict(saved, NOW, "abc")
    store.save_matches(saved, [replace(FIXTURE, kickoff_at=KICKOFF + timedelta(hours=1))],
                       "football-data")
    assert live.predict(saved, NOW + timedelta(hours=1), "abc") == 4
    assert len(predictions(saved)) == 8


def test_ignora_resultados_que_aun_no_se_conocian(saved):
    live.predict(saved, NOW, "abc")
    first = predictions(saved)
    saved.execute("alter table match_predictions disable trigger all")
    saved.execute("delete from match_predictions")
    saved.execute("alter table match_predictions enable trigger all")
    late = replace(played("Arsenal", "Fulham", 1, (0, 9)),
                   result_available_at=NOW + timedelta(minutes=1))
    store.save_matches(saved, [late], "football-data")
    live.predict(saved, NOW, "abc")
    # Otro equipo en el calculo cambia el redondeo del ultimo decimal; un 0-9 filtrado, mucho mas.
    for new, old in zip(predictions(saved), first, strict=True):
        assert new[:2] == old[:2]
        assert new[2:5] == pytest.approx(old[2:5], abs=1e-9)


@pytest.mark.parametrize("sql", [
    "update match_predictions set p_home = 0.9", "delete from match_predictions",
    "truncate match_predictions"])
def test_una_prediccion_no_se_puede_cambiar(saved, sql):
    live.predict(saved, NOW, "abc")
    with pytest.raises(psycopg.errors.RaiseException, match="inalterable"):
        saved.execute(sql)


def test_la_base_rechaza_predicciones_tardias(saved):
    live.predict(saved, NOW, "abc")
    saved.execute("update matches set kickoff_at = now() - interval '1 minute' where id ="
                  " (select match_id from match_predictions limit 1)")
    with pytest.raises(psycopg.errors.RaiseException, match="empezado"):
        saved.execute(
            "insert into match_predictions (match_id, model_version_id, cutoff,"
            " kickoff_at_prediction, trained_until, p_home, p_draw, p_away)"
            " select match_id, model_version_id, 'T-1h', now() - interval '1 minute', now(),"
            " p_home, p_draw, p_away from match_predictions limit 1")


def test_la_hora_la_pone_la_base(saved):
    live.predict(saved, NOW, "abc")
    saved.execute(
        "insert into match_predictions (match_id, model_version_id, cutoff, created_at,"
        " kickoff_at_prediction, trained_until, p_home, p_draw, p_away)"
        " select match_id, model_version_id, 'T-1h', '2020-01-01', kickoff_at_prediction,"
        " trained_until, p_home, p_draw, p_away from match_predictions limit 1")
    [oldest] = saved.execute("select min(created_at) from match_predictions").fetchone()
    assert oldest > datetime.now(UTC) - timedelta(minutes=5)


def test_el_publico_puede_leer_pero_no_escribir(saved):
    live.predict(saved, NOW, "abc")
    saved.execute("set local role anon")
    assert len(predictions(saved)) == 4
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        saved.execute("insert into model_versions (name, version) values ('x', '1')")


def test_cambiar_parametros_sin_cambiar_version_falla(saved, monkeypatch):
    live.predict(saved, NOW, "abc")
    monkeypatch.setitem(live.MODELS["elo"], "params", {"k": 99})
    with pytest.raises(live.VersionMismatch, match="elo"):
        live.predict(saved, NOW + timedelta(hours=23, minutes=15), "abc")
