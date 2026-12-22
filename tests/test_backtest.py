import json
from datetime import UTC, datetime

import pytest

from futbol import backtest
from futbol.model import Match
from futbol.models.walk import Prediction


def test_la_temporada_reservada_no_entra(openfootball_dir):
    read = lambda path: json.loads((openfootball_dir / path).read_text(encoding="utf-8"))  # noqa: E731
    matches = backtest.load(read)
    assert max(m.season for m in matches) == "2024-25"
    assert "Manchester City FC" not in {m.home for m in matches}


def test_los_periodos_no_se_solapan_ni_tocan_la_reservada():
    assert not set(backtest.DEVELOPMENT) & set(backtest.VALIDATION)
    assert backtest.RESERVED not in backtest.DEVELOPMENT + backtest.VALIDATION
    assert (backtest.DEVELOPMENT[0], backtest.VALIDATION[-1]) == ("2013-14", "2024-25")


def test_evaluar_exige_las_mismas_predicciones():
    when = datetime(2024, 8, 17, tzinfo=UTC)
    m = Match("PL", "2024-25", 1, "A", "B", when, "time", "finished", 1, 0)
    with pytest.raises(ValueError, match="mismos partidos"):
        backtest.compare([], [Prediction((0.5, 0.3, 0.2), match=m)], ("2024-25",))


def test_separa_los_partidos_sin_publico():
    def made(day):
        when = datetime.fromisoformat(day + "T15:00:00+00:00")
        m = Match("PL", "2019-20", 1, "A", "B", when, "time", "finished", 1, 0)
        return Prediction((0.5, 0.3, 0.2), match=m)

    before, during, after = made("2020-03-09"), made("2020-06-17"), made("2021-08-13")
    assert backtest.without_crowd([before, during, after]) == [during]


def test_evalua_los_mercados_de_goles():
    when = datetime(2024, 8, 17, tzinfo=UTC)
    made = [
        Prediction((0.5, 0.3, 0.2), over25=0.6, btts=0.7,
                   match=Match("PL", "2024-25", 1, "A", "B", when, "time", "finished", *goals))
        for goals in [(2, 1), (3, 0), (1, 1)]
    ]
    p, happened = backtest.goal_market(made, ("2024-25",), "over25")
    assert (p.tolist(), happened.tolist()) == ([0.6] * 3, [True, True, False])
    p, happened = backtest.goal_market(made, ("2024-25",), "btts")
    assert (p.tolist(), happened.tolist()) == ([0.7] * 3, [True, False, True])
