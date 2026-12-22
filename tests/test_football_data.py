from datetime import UTC, datetime

import pytest

from futbol import football_data as fd

NOW = datetime(2026, 12, 22, 20, 0, tzinfo=UTC)


def match(status="FINISHED", full=(2, 1), half=(1, 0), **changes):
    pair = lambda p: {"home": p[0], "away": p[1]}  # noqa: E731
    return {"utcDate": "2026-12-20T15:00:00Z", "status": status, "matchday": 17,
            "homeTeam": {"name": "Arsenal FC"}, "awayTeam": {"name": "Everton FC"},
            "score": {"fullTime": pair(full), "halfTime": pair(half)}} | changes


def test_partido_terminado():
    [m] = fd.parse({"matches": [match()]}, "2026-27", NOW)
    assert (m.home, m.away, m.home_goals, m.away_goals, m.status) == (
        "Arsenal FC", "Everton FC", 2, 1, "finished")
    assert m.kickoff_at == datetime(2026, 12, 20, 15, 0, tzinfo=UTC)


def test_el_resultado_esta_disponible_cuando_lo_vimos():
    [m] = fd.parse({"matches": [match()]}, "2026-27", NOW)
    assert m.result_available_at == NOW


def test_en_juego_no_guarda_marcador_parcial():
    [m] = fd.parse({"matches": [match("IN_PLAY")]}, "2026-27", NOW)
    assert (m.status, m.home_goals, m.result_available_at) == ("live", None, None)


@pytest.mark.parametrize("status,expected", [
    ("TIMED", "time"), ("SCHEDULED", "day")])
def test_scheduled_todavia_no_tiene_hora_confirmada(status, expected):
    [m] = fd.parse({"matches": [match(status, (None, None), (None, None))]}, "2026-27", NOW)
    assert (m.status, m.kickoff_precision) == ("scheduled", expected)


def test_estado_desconocido_falla():
    with pytest.raises(KeyError):
        fd.parse({"matches": [match("NUEVO")]}, "2026-27", NOW)
