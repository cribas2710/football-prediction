from datetime import timedelta

import httpx
import psycopg
import pytest
from test_live import KICKOFF, played

from futbol import match_details, pitchapi, store, teams

HOME, AWAY = {"id": "t1", "name": "Arsenal"}, {"id": "t2", "name": "Chelsea"}
SEASON = "2026-27"
# Jugaron 12 por equipo y ninguno esta en player_stats.
UNKNOWN = sorted(f"{t}{n}" for t in "ha" for n in range(1, 13))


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


def shot(id_, team, minute, event="Goal", xg=0.5, **more):
    return {"player": {"id": id_, "name": id_}, "team_id": team, "x": 94.0, "y": 34.0,
            "expected_goals": xg, "shot_type": "RightFoot", "situation": "RegularPlay",
            "minute": minute, "event_type": event} | more  # fmt: skip


def shots(*extra):
    """3-0: dos del local y uno en propia puerta del visitante."""
    first = [shot("h9", "t1", 10), shot("h9", "t1", 45, minute_added=2, xg=0.1)]
    own = shot("a4", "t2", 80, xg=0, is_own_goal=True, x=2.0)
    saved = shot("a9", "t2", 60, "AttemptSaved", 0.2, is_blocked=True)
    return {"periods": [{"shots": first}, {"shots": [saved, own, *extra]}]}


def lineups(confirmed=True, count=11):
    def side(letter):
        def man(n, **more):
            return {"player_id": f"{letter}{n}", "name": f"{letter}{n}", "shirt_number": str(n),
                    "is_captain": n == 4, "pitch_x": 0.5, "pitch_y": 0.25} | more  # fmt: skip
        return {"formation": "4-3-3", "confirmed": confirmed, "coach": {"name": "Entrenador"},
                "starters": [man(n) for n in range(1, count + 1)],
                "subs": [man(12, pitch_x=0, pitch_y=0), man(13, pitch_x=0, pitch_y=0)]}  # fmt: skip
    return {"home_team": HOME, "away_team": AWAY, "home": side("h"), "away": side("a")}


def people(missing=()):
    def man(letter, n):
        top = {"m": {"key": "minutes_played", "stat": {"value": 90}},
               "a": {"key": "assists", "stat": {"value": 1}}}
        groups = [{"key": "top_stats", "stats": top}] if n != 13 else []
        return {"player": {"id": f"{letter}{n}", "name": f"{letter}{n}"},
                "team_id": "t1" if letter == "h" else "t2", "stats": groups}  # fmt: skip
    return [man(t, n) for t in "ha" for n in range(1, 14) if f"{t}{n}" not in missing]


class Api:
    """PitchAPI de mentira: cuenta lo que se le pide."""

    def __init__(self, score=(3, 0), **answers):
        self.asked = []
        self.answers = {"advanced": advanced(), "stats": stats(), "shots": shots(),
                        "lineups": lineups(), "players": people()} | answers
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
    assert load(saved, Api()) == pitchapi.Result(1, [], 0, UNKNOWN)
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
    Api(stats=stats(None)), Api(advanced=advanced(tilt=None)),
    Api(shots=shots(shot("h9", "t1", 88))), Api(lineups=lineups(confirmed=False)),
    Api(lineups=lineups(count=10)), Api(players=people(["h9"])), Api(players=None)])
def test_lo_incompleto_o_que_no_cuadra_no_entra_y_se_avisa(saved, api):
    assert load(saved, api) == pitchapi.Result(0, ["Arsenal - Chelsea"], 1, [])
    assert rows(saved) == []
    assert saved.execute("select count(*) from match_shots").fetchone() == (0,)


def test_la_web_lee_las_cifras_pero_no_la_respuesta_original(saved):
    load(saved, Api())
    saved.execute("set local role anon")
    assert len(rows(saved)) == 2
    for table in ("footballers", "match_lineups", "match_players", "match_shots"):
        assert saved.execute(f"select count(*) from {table}").fetchone()[0]
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        saved.execute("select 1 from internal.pitchapi_matches")


def player(conn, id_):
    return conn.execute(
        "select t.name, number, starter, played, minutes, assists, goals, shots, round(xg::numeric,"
        " 2)::float from match_players p join teams t on t.id = p.team_id"
        " where footballer_id = %s", [id_]).fetchone()


def test_guarda_tiros_y_alineaciones(saved):
    load(saved, Api())
    assert player(saved, "h9") == ("Arsenal", 9, True, True, 90, 1, 2, 2, 0.6)
    # En propia puerta no es un gol ni un tiro suyo; sin jugar, los minutos quedan vacios.
    assert player(saved, "a4")[6:8] == (0, 0)
    assert player(saved, "a13") == ("Chelsea", 13, False, False, None, None, 0, 0, 0)
    assert saved.execute(
        "select t.name, minute, added, outcome, own_goal from match_shots s"
        " join teams t on t.id = s.team_id order by number").fetchall() == [
        ("Arsenal", 10, None, "goal", False), ("Arsenal", 45, 2, "goal", False),
        ("Chelsea", 60, None, "blocked", False), ("Chelsea", 80, None, "goal", True)]


def test_un_partido_anterior_a_los_tiros_se_completa(saved):
    load(saved, Api())
    saved.execute("update internal.pitchapi_matches set shots = null")
    assert load(saved, Api()).loaded == 1
    assert saved.execute("select count(*) from match_shots").fetchone() == (4,)


def test_une_a_cada_jugador_con_su_ficha_y_no_adivina(saved):
    names = {"h1": "Gabriel Souza", "h2": "Martin Odegaard", "h3": "Declan Rice", "h4": "Oli"}
    sheet = lineups()
    for man in sheet["home"]["starters"]:
        man["name"] = names.get(man["player_id"], man["name"])
    load(saved, Api(lineups=sheet))
    [team] = saved.execute("select id from teams where name = 'Arsenal'").fetchone()
    [season] = saved.execute("select id from seasons where label = %s", [SEASON]).fetchone()
    # Dos "Gabriel" posibles: ninguno. Odegaard, con otra grafia. Oli, por la lista de alias.
    for code, name in enumerate(["Gabriel", "Souza", "Martin Ødegaard", "Rice", "Oliver"], 1):
        saved.execute(
            "insert into player_stats (season_id, player_code, name, position, team_id, played,"
            " minutes, goals, penalties, assists, shots, shots_on_target, chances_created, xg, xa,"
            " through) values (%s, %s, %s, 'Midfield', %s, 1, 90, 0, 0, 0, 0, 0, 0, 0, 0, now())",
            [season, code, name, team])
    unknown = match_details.link(saved, SEASON, {"h4": 5})
    codes = dict(saved.execute("select id, player_code from footballers where id < 'h5'"
                               " and id like 'h%%' and length(id) = 2"))
    assert codes == {"h1": None, "h2": 3, "h3": 4, "h4": 5}
    assert "Gabriel Souza" in unknown and "Declan Rice" not in unknown
