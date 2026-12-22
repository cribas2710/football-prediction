from datetime import UTC, datetime, timedelta

import httpx
import pytest

from futbol import odds, store, teams
from futbol.model import Match

KICKOFF = datetime(2026, 12, 26, 15, 0, tzinfo=UTC)


def event(home="Arsenal", away="Everton", start="2026-12-26T15:00:00Z"):
    return {"id": f"{home}-{away}", "commence_time": start, "home_team": home, "away_team": away,
            "bookmakers": [{"key": "casa", "markets": [
                {"key": "h2h", "outcomes": [{"name": home, "price": 1.5},
                                            {"name": away, "price": 6},
                                            {"name": "Draw", "price": 4}]},
                {"key": "totals", "outcomes": [{"name": "Over", "price": 1.9, "point": 2.5},
                                               {"name": "Under", "price": 1.9, "point": 2.5}]}]}]}


BTTS = {"bookmakers": [{"key": "casa", "markets": [
    {"key": "btts", "outcomes": [{"name": "Yes", "price": 1.8}, {"name": "No", "price": 2}]}]}]}


class Api:
    def __init__(self, events):
        self.events, self.calls = events, []

    def __call__(self, request):
        self.calls.append(request.url.path)
        body = BTTS if "/events/" in request.url.path else self.events
        cost = "1" if "/events/" in request.url.path else "2"
        return httpx.Response(200, json=body, headers={"x-requests-last": cost})


@pytest.fixture
def saved(conn):
    teams.sync_aliases(conn)
    store.save_matches(conn, [
        Match("PL", "2026-27", 18, "Arsenal", "Everton", KICKOFF, "time", "scheduled")
    ], "football-data")
    return conn


def capture(conn, api, before, **kwargs):
    with httpx.Client(transport=httpx.MockTransport(api)) as client:
        return odds.capture(conn, client, "clave", KICKOFF - before, **kwargs)


@pytest.mark.parametrize("before,expected", [
    (timedelta(hours=26, minutes=1), None), (timedelta(hours=26), "T-24h"),
    (timedelta(hours=22), "T-24h"), (timedelta(hours=21, minutes=59), None),
    (timedelta(minutes=61), None), (timedelta(minutes=60), "T-1h"),
    (timedelta(minutes=10), "T-1h"), (timedelta(minutes=9), None)])
def test_ventanas(before, expected):
    assert odds.cutoff_for(KICKOFF, KICKOFF - before) == expected


def test_guarda_los_tres_mercados(saved):
    api = Api([event()])
    assert capture(saved, api, timedelta(hours=24)) == 7
    rows = saved.execute(
        "select market, line, outcome, price from internal.odds_snapshots order by id").fetchall()
    assert [(m, float(li) if li else None, o, float(p)) for m, li, o, p in rows] == [
        ("h2h", None, "home", 1.5), ("h2h", None, "away", 6), ("h2h", None, "draw", 4),
        ("totals", 2.5, "over", 1.9), ("totals", 2.5, "under", 1.9),
        ("btts", None, "yes", 1.8), ("btts", None, "no", 2)]
    assert saved.execute("select requests, credits from internal.api_usage").fetchone() == (2, 3)


def test_no_gasta_creditos_dos_veces_en_la_misma_ventana(saved):
    api = Api([event()])
    capture(saved, api, timedelta(hours=24))
    capture(saved, api, timedelta(hours=23))
    assert len(api.calls) == 2
    capture(saved, api, timedelta(minutes=45))
    assert len(api.calls) == 4


def test_fuera_de_ventana_no_llama(saved):
    api = Api([event()])
    assert capture(saved, api, timedelta(hours=10)) == 0
    assert api.calls == []


def test_evento_ya_empezado_se_descarta(saved):
    """Si el partido se adelanto, sus cuotas ya son en vivo y no sirven."""
    api = Api([event(start="2026-12-26T13:00:00Z")])
    assert capture(saved, api, timedelta(minutes=30)) == 0


def test_se_detiene_antes_de_agotar_el_plan(saved):
    saved.execute("insert into internal.api_usage select id, '2026-12-02', 1, 480"
                  " from internal.sources where code = 'the-odds-api'")
    api = Api([event()])
    with pytest.raises(odds.BudgetExceeded):
        capture(saved, api, timedelta(hours=24))
    assert api.calls == []


def test_captura_manual_toma_los_proximos_partidos(saved):
    assert capture(saved, Api([event()]), timedelta(days=4), manual=True) == 7
    assert saved.execute("select distinct cutoff from internal.odds_captures").fetchall() == [
        ("manual",)]


def test_un_equipo_desconocido_no_impide_guardar_los_demas(saved):
    api = Api([event(home="Equipo Nuevo"), event()])
    assert capture(saved, api, timedelta(hours=24)) == 7
    assert teams.pending(saved) == [("the-odds-api", "Equipo Nuevo")]


def test_si_btts_falla_no_se_repite_el_gasto(saved):
    class SinBtts(Api):
        def __call__(self, request):
            response = super().__call__(request)
            return httpx.Response(422) if "/events/" in request.url.path else response

    api = SinBtts([event()])
    assert capture(saved, api, timedelta(hours=24)) == 5
    capture(saved, api, timedelta(hours=23))
    assert len(api.calls) == 2
