from datetime import timedelta

import httpx
import pytest
from test_live import KICKOFF, played

from futbol import http, player_stats, store, teams

TEAMS = [{"code": "3", "name": "Arsenal"}, {"code": "8", "name": "Chelsea"}]
PLAYERS = [
    {"player_code": "100", "player_id": "1", "first_name": "Bruno", "second_name": "Borges Fernándes",  # noqa: E501
     "web_name": "B.Fernandes", "team_code": "3", "position": "Midfielder"},
    {"player_code": "200", "player_id": "2", "first_name": "Oli", "second_name": "McBurnie",
     "web_name": "McBurnie", "team_code": "8", "position": "Forward"},
]  # fmt: skip
KNOWN = {
    "squads": {"Arsenal": [{"id": 7, "name": "Bruno Fernandes", "position": "Midfield"}],
               "Chelsea": [{"id": 8, "name": "Oliver McBurnie", "position": "Offence"}]},
    "scorers": [],
}  # fmt: skip


def line(player, minutes="90", **values):
    empty = dict.fromkeys(player_stats.TOTALS.values(), "")
    return empty | {"player_id": player, "match_id": "a", "minutes_played": minutes, **values}


def match(home="3.0", away="8.0", score=(3, 0), done="True", id_="a"):
    return {"match_id": id_, "home_team": home, "away_team": away, "finished": done,
            "home_score": f"{score[0]}.0", "away_score": f"{score[1]}.0"}  # fmt: skip


@pytest.fixture
def saved(conn, monkeypatch):
    monkeypatch.setattr(player_stats, "load_aliases", dict)
    teams.sync_aliases(conn)
    store.save_matches(conn, [played("Arsenal", "Chelsea", 30, (3, 0))], "football-data")
    return conn


def run(conn, lines, matches=None):
    data = player_stats.Data(PLAYERS, TEAMS, matches or [match()], lines)
    return player_stats.save(conn, data, "2026-27", KNOWN, KICKOFF)


def test_totales_y_ficha(saved):
    lines = [
        line("1", goals="2.0", total_shots="4.0", shots_on_target="3.0", xg="1.234", xa=""),
        line("2", minutes="0.0"),
    ]
    result = run(saved, lines)
    assert (result.players, result.matches, result.skipped, result.unknown) == (1, 1, [], [])
    assert saved.execute(
        "select football_data_id, name, position, played, minutes, goals, assists, shots, xg, xa,"
        " through from player_stats"
    ).fetchall() == [
        (7, "Bruno Fernandes", "Midfield", 1, 90, 2, 0, 4, 1.23, 0, KICKOFF - timedelta(days=30))
    ]
    [stats] = saved.execute("select stats from internal.player_match_stats").fetchone()
    assert stats["goals"] == "2.0" and "xa" not in stats


def test_repetir_la_carga_sustituye(saved):
    for goals in ("1.0", "2.0"):
        run(saved, [line("1", goals=goals)])
    assert saved.execute("select goals from player_stats").fetchall() == [(2,)]
    assert saved.execute("select count(*) from internal.player_match_stats").fetchone() == (1,)


def test_un_marcador_distinto_no_entra(saved):
    with pytest.raises(http.ApiError):
        run(saved, [line("1")], [match(score=(2, 0))])
    assert saved.execute("select count(*) from player_stats").fetchone() == (0,)


def test_sin_ficha_clara_no_se_adivina(saved):
    result = run(saved, [line("2", goals="1.0", total_shots="1", shots_on_target="1")])
    assert result.unknown == ["Oli McBurnie"]
    assert saved.execute(
        "select football_data_id, name, position from player_stats"
    ).fetchone() == (None, "Oli McBurnie", "Offence")


def test_equivalencia_revisada_y_repetidos():
    clubs = {"3": "Arsenal", "8": "Chelsea"}
    found = player_stats.identify(PLAYERS, clubs, KNOWN, {200: 8})
    assert {c: p["id"] for c, p in found.items()} == {100: 7, 200: 8}
    assert player_stats.identify(PLAYERS, clubs, KNOWN, {200: 7}) == {}


def test_la_web_lee_los_totales_pero_no_el_detalle(saved):
    run(saved, [line("1")])
    saved.execute("set local role anon")
    assert saved.execute("select count(*) from player_stats").fetchone() == (1,)
    with pytest.raises(Exception, match="permission denied"):
        saved.execute("select 1 from internal.player_match_stats")


def test_se_detiene_en_la_primera_jornada_sin_publicar():
    seen = []

    def answer(request):
        seen.append(request.url.path)
        if "GW2/" in request.url.path:
            return httpx.Response(404)
        head = "match_id,finished\na,True\n" if "matches" in request.url.path else "code\n3\n"
        return httpx.Response(200, text=head)

    with httpx.Client(transport=httpx.MockTransport(answer)) as client:
        data = player_stats.fetch(client, "2026-27")
    assert "2026-2027" in seen[0] and len(data.matches) == 1 and len(data.lines) == 1
