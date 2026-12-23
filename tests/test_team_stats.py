from datetime import timedelta

import pytest
from test_live import KICKOFF, played

from futbol import live, store, team_stats, teams

SEASON = "2026-27"


def rows(title="Arsenal 3-0 Chelsea", xg=("2.5", "0.4"), clubs=("Arsenal", "Chelsea")):
    return [{"Team": t, "xG": x, "PPDA": "9.1", "Match": title, "Date": "2026-11-22"}
            for t, x in zip(clubs, xg, strict=True)]  # fmt: skip


@pytest.fixture
def saved(conn):
    teams.sync_aliases(conn)
    store.save_matches(conn, [played("Arsenal", "Chelsea", 30, (3, 0))], "football-data")
    return conn


def xg(conn, now=KICKOFF):
    history, _ = live.load_history(conn, now)
    return [(m.home_xg, m.away_xg) for m in history.values()]


def test_el_xg_llega_al_equipo_correcto(saved):
    result = team_stats.save(saved, rows()[::-1], SEASON, KICKOFF)
    assert result == team_stats.Result(1, [], 0)
    assert xg(saved) == [(2.5, 0.4)]


def test_repetir_corrige_sin_duplicar(saved):
    team_stats.save(saved, rows(), SEASON, KICKOFF)
    team_stats.save(saved, rows(xg=("2.0", "0.4")), SEASON, KICKOFF)
    assert xg(saved) == [(2.0, 0.4)]


@pytest.mark.parametrize("bad", [
    rows("Arsenal 2-0 Chelsea"), rows("Chelsea 3-0 Arsenal"), rows(xg=("2.5", "")), rows()[:1]])
def test_lo_que_no_cuadra_no_entra_y_se_avisa(saved, bad):
    result = team_stats.save(saved, bad, SEASON, KICKOFF)
    assert (result.matches, len(result.skipped), result.late) == (0, 1, 1)
    assert xg(saved) == [(None, None)]


def test_el_xg_no_se_ve_antes_que_el_resultado(saved):
    team_stats.save(saved, rows(), SEASON, KICKOFF)
    assert xg(saved, KICKOFF - timedelta(days=30)) == [(None, None)]


def test_las_temporadas_guardadas_no_se_repiten(saved):
    assert team_stats.pending(saved, SEASON) == [
        "2021-22", "2022-23", "2023-24", "2024-25", "2025-26", SEASON]


def test_la_web_no_puede_leerlo(saved):
    team_stats.save(saved, rows(), SEASON, KICKOFF)
    saved.execute("set local role anon")
    with pytest.raises(Exception, match="permission denied"):
        saved.execute("select 1 from internal.team_match_stats")
