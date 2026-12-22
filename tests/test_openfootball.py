import json
from datetime import UTC, datetime

import pytest

from futbol import openfootball as of


def match(**changes):
    base = {"round": "Matchday 1", "date": "2024-08-17", "time": "15:00",
            "team1": "Arsenal FC", "team2": "Everton FC", "score": {"ft": [2, 1], "ht": [1, 0]}}
    return base | changes


def parse(*matches):
    return of.parse({"matches": list(matches)}, "PL", "2024-25")


def test_marcador_normal_y_hora_de_verano_a_utc():
    [m] = parse(match())
    assert (m.home_goals, m.away_goals, m.home_goals_ht, m.away_goals_ht) == (2, 1, 1, 0)
    assert m.kickoff_at == datetime(2024, 8, 17, 14, 0, tzinfo=UTC)
    assert (m.kickoff_precision, m.matchday, m.status) == ("time", 1, "finished")


def test_hora_de_invierno_coincide_con_utc():
    [m] = parse(match(date="2024-12-26"))
    assert m.kickoff_at == datetime(2024, 12, 26, 15, 0, tzinfo=UTC)


def test_cero_a_cero_en_formato_lista_no_se_pierde():
    [m] = parse(match(score=[0, 0]))
    assert (m.home_goals, m.away_goals, m.home_goals_ht, m.away_goals_ht) == (0, 0, 0, 0)
    assert m.status == "finished"


def test_descanso_ausente_se_deduce_solo_en_un_cero_a_cero():
    [cero, otro] = parse(match(score={"ft": [0, 0]}), match(score={"ft": [1, 0]}))
    assert (cero.home_goals_ht, cero.away_goals_ht) == (0, 0)
    assert (otro.home_goals_ht, otro.away_goals_ht) == (None, None)


def test_sin_marcador_queda_programado():
    m = match()
    del m["score"]
    [m] = parse(m)
    assert (m.status, m.home_goals, m.result_available_at) == ("scheduled", None, None)


def test_sin_hora_solo_se_conoce_el_dia():
    m = match()
    del m["time"]
    [m] = parse(m)
    assert (m.kickoff_precision, m.kickoff_at.date().isoformat()) == ("day", "2024-08-17")


def test_resultado_historico_disponible_al_dia_siguiente():
    [m] = parse(match(time="20:00"))
    assert m.result_available_at == datetime(2024, 8, 18, 0, 0, tzinfo=UTC)


@pytest.mark.parametrize("round_", ["Playoffs", "Semifinals", "Final", "Finals, Final", None])
def test_playoffs_se_excluyen(round_):
    m = match(round=round_)
    if round_ is None:
        del m["round"]
    assert parse(m) == []


def test_jornada_con_prefijo_regular():
    [m] = parse(match(round="Regular, Matchday 46"))
    assert m.matchday == 46


def test_formato_de_marcador_desconocido_falla():
    with pytest.raises(ValueError, match="marcador"):
        parse(match(score={"otro": [1, 0]}))


def test_datos_reales_completos(openfootball_dir):
    read = lambda path: json.loads((openfootball_dir / path).read_text(encoding="utf-8"))  # noqa: E731
    seasons = of.load_history(read)
    pl = [m for m in seasons if m.competition == "PL"]
    assert len(pl) == 6080
    assert len({m.season for m in pl}) == 16
    assert len([m for m in seasons if m.competition == "ELC"]) == 14 * 552
    assert all(m.status == "finished" for m in seasons)
    assert all(m.home_goals_ht is not None for m in pl)
