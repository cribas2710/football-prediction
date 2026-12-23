from datetime import timedelta

import httpx
import psycopg
import pytest
from test_live import KICKOFF, played

from futbol import pitchapi, store, teams

HOME, AWAY = {"id": "t1", "name": "Arsenal"}, {"id": "t2", "name": "Chelsea"}
SEASON = "2026-27"


def advanced(first=HOME, second=AWAY, tilt=60.0):
    def side(team, tilt, passes):
        return {"team": team, "territory": {"field_tilt": tilt},
                "passing": {"progressive_passes": 30},
                "defending": {"opponent_passes": passes, "defensive_actions": 25},
                "tempo": {"direct_attacks": 9}}  # fmt: skip
    return {"teams": [side(first, tilt, 200), side(second, 40.0, 400)]}


def stats(xg="2.50"):
    def item(key, home, away):
        return {"key": key, "home": home, "away": away}
    items = [item("expected_goals", xg, "0.40"), item("expected_goals_set_play", "0.30", "0.00"),
             item("expected_goals_on_target", "2.10", "0.00"), item("BallPossesion", "55", "45")]
    half = {"period": "FirstHalf", "groups": [{"items": [item("expected_goals", "9", "9")]}]}
    return {"home_team": HOME, "away_team": AWAY,
            "periods": [{"period": "All", "groups": [{"items": items}]}, half]}  # fmt: skip


class Api:
    """PitchAPI de mentira: cuenta lo que se le pide."""

    def __init__(self, score=(3, 0), **answers):
        self.asked = []
        self.answers = {"advanced": advanced(), "stats": stats()} | answers
        self.score = score

    def __call__(self, request):
        assert request.headers["X-API-KEY"] == "clave"
        path = request.url.path
        self.asked.append(path)
        if path.endswith("/leagues"):
            data = {"leagues": [{"id": "x", "name": "Premier League", "country_code": "RUS"},
                                {"id": "l", "name": "Premier League", "country_code": "ENG"}]}
        elif path.endswith("/leagues/l/matches"):
            assert request.url.params["season"] == "2026/2027"
            data = {"matches": [{"id": "m", "home_team": HOME, "away_team": AWAY,
                                 "score_home": self.score[0], "score_away": self.score[1]}]}
        elif (data := self.answers[path.rsplit("/", 1)[1]]) is None:
            return httpx.Response(404)
        return httpx.Response(200, json={"data": data})


@pytest.fixture
def saved(conn):
    teams.sync_aliases(conn)
    store.save_matches(conn, [played("Arsenal", "Chelsea", 30, (3, 0))], "football-data")
    return conn


def load(conn, api, now=KICKOFF):
    with httpx.Client(transport=httpx.MockTransport(api)) as client:
        return pitchapi.load(conn, client, "clave", SEASON, now)


def rows(conn):
    return conn.execute(
        "select t.name, xg, xg_on_target, possession, field_tilt, opponent_passes"
        " from team_match_metrics m join teams t on t.id = m.team_id order by t.name").fetchall()


def test_guarda_cada_equipo_con_sus_cifras_del_partido_completo(saved):
    assert load(saved, Api()) == pitchapi.Result(1, [], 0)
    assert rows(saved) == [("Arsenal", 2.5, 2.1, 55, 60, 200), ("Chelsea", 0.4, 0, 45, 40, 400)]


def test_un_partido_asentado_no_se_vuelve_a_pedir(saved):
    load(saved, Api())
    api = Api()
    assert load(saved, api).loaded == 0
    assert len(api.asked) == 2  # ligas y calendario


def test_un_partido_reciente_se_corrige(saved):
    load(saved, Api(), KICKOFF - timedelta(days=29))
    assert load(saved, Api(stats=stats("2.70"))).loaded == 1
    assert rows(saved)[0][1] == 2.7


@pytest.mark.parametrize("api", [
    Api(score=(2, 0)), Api(advanced=None), Api(advanced=advanced(AWAY, HOME)),
    Api(stats=stats(None)), Api(advanced=advanced(tilt=None))])
def test_lo_incompleto_o_que_no_cuadra_no_entra_y_se_avisa(saved, api):
    assert load(saved, api) == pitchapi.Result(0, ["Arsenal - Chelsea"], 1)
    assert rows(saved) == []


def test_la_web_lee_las_cifras_pero_no_la_respuesta_original(saved):
    load(saved, Api())
    saved.execute("set local role anon")
    assert len(rows(saved)) == 2
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        saved.execute("select 1 from internal.pitchapi_matches")
