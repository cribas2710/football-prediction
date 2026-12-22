from collections import Counter
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from itertools import permutations

import numpy as np
import pytest

from futbol.model import Match
from futbol.models import elo, naive, walk

START = datetime(2020, 8, 1, 15, 0, tzinfo=UTC)


def match(home, away, day, goals=(1, 0), competition="PL", season="2020-21"):
    kickoff = START + timedelta(days=day)
    return Match(competition, season, 1 + day // 7, home, away, kickoff, "time", "finished", *goals,
                 None, None, kickoff.replace(hour=0) + timedelta(days=1))


def league(season="2020-21", start=0, teams="ABCDEF"):
    """Cada equipo gana a los que van despues en el alfabeto. Tres partidos por fecha."""
    pairs = list(permutations(teams, 2))
    return [match(h, a, start + 3 * i, (2, 0) if h < a else (0, 1), season=season)
            for i, (h, a) in enumerate(pairs)]


MODELS = [naive.Naive, elo.Elo]


@pytest.mark.parametrize("model", MODELS)
def test_las_probabilidades_suman_uno(model):
    for p in walk.walk_forward(model(), league()):
        assert sum(p.outcome) == pytest.approx(1)
        assert min(p.outcome) > 0


@pytest.mark.parametrize("model", MODELS)
def test_futuro_alterado_no_cambia_predicciones_pasadas(model):
    original = league()
    altered = original[:15] + [replace(m, home_goals=0, away_goals=9) for m in original[15:]]
    first = walk.walk_forward(model(), original)
    second = walk.walk_forward(model(), altered)
    assert [p.outcome for p in first[:16]] == [p.outcome for p in second[:16]]
    assert first[20].outcome != second[20].outcome


@pytest.mark.parametrize("model", MODELS)
def test_no_usa_resultados_del_mismo_dia_ni_de_la_vispera(model):
    """A 24 horas del partido, el resultado de la vispera todavia no se conocia."""
    base = [match("A", "B", 0), match("C", "D", 9), match("A", "C", 10), match("B", "D", 10)]
    changed = [base[0]] + [replace(m, home_goals=0, away_goals=9) for m in base[1:]]
    assert [p.outcome for p in walk.walk_forward(model(), base)] == [
        p.outcome for p in walk.walk_forward(model(), changed)]


def test_solo_se_predice_la_premier():
    matches = [match("A", "B", 0), match("X", "Y", 0, competition="ELC")]
    assert [p.match.home for p in walk.walk_forward(elo.Elo(), matches)] == ["A"]


def test_ingenua_repite_las_frecuencias_pasadas():
    results = [(1, 0), (2, 1), (1, 1), (0, 1)]
    past = [match("A", "B", 7 * i, goals) for i, goals in enumerate(results)]
    last = walk.walk_forward(naive.Naive(), past + [match("A", "B", 70)])[-1]
    # Suma un partido de cada resultado para no dar nunca probabilidad cero.
    assert last.outcome == pytest.approx((3 / 7, 2 / 7, 2 / 7))
    assert last.over25 == pytest.approx(2 / 6)
    assert last.btts == pytest.approx(3 / 6)


def started(params=None, **divisions):
    model = elo.Elo(params or elo.Params())
    model.start_season({k: set(v) for k, v in divisions.items()})
    return model


def test_elo_reparte_los_mismos_puntos_que_quita():
    model = started(elo.Params(k=20, home=0, margin=False), PL="AB")
    model.observe(match("A", "B", 0))
    assert model.ratings == pytest.approx({"A": 1510, "B": 1490})


def test_ganar_en_casa_vale_menos_que_fuera():
    params = elo.Params(k=20, home=60, margin=False)
    home, away = started(params, PL="AB"), started(params, PL="AB")
    home.observe(match("A", "B", 0, (1, 0)))
    away.observe(match("B", "A", 0, (0, 1)))
    assert home.ratings["A"] < 1510 < away.ratings["A"]


def test_goleada_mueve_mas_puntos():
    params = elo.Params(k=20, home=0, margin=True)
    narrow, wide = started(params, PL="AB"), started(params, PL="AB")
    narrow.observe(match("A", "B", 0, (1, 0)))
    wide.observe(match("A", "B", 0, (4, 0)))
    assert wide.ratings["A"] > narrow.ratings["A"]


def test_el_mejor_acaba_siendo_favorito():
    last = walk.walk_forward(elo.Elo(), league() + league("2021-22", 400))[-1]
    assert (last.match.home, last.match.away) == ("F", "E")
    first_again = walk.walk_forward(elo.Elo(), league() + league("2021-22", 400))[30]
    assert (first_again.match.home, first_again.match.away) == ("A", "B")
    assert first_again.outcome[0] > last.outcome[0]


def test_ascendido_conserva_su_nivel_de_championship():
    params = elo.Params(gap=200, carry=1)
    model = started(params, PL="AB", ELC="XY")
    assert model.ratings["X"] == 1300
    model.ratings["X"] = 1380
    model.start_season({"PL": {"A", "X"}, "ELC": {"B", "Y"}})
    assert model.ratings["X"] == 1380


def test_ascendido_sin_datos_toma_la_media_de_los_descendidos():
    model = started(elo.Params(carry=1), PL="ABC")
    model.ratings.update(A=1600, B=1420, C=1400)
    model.start_season({"PL": {"A", "N", "M"}})
    assert model.ratings == {"A": 1600, "N": 1410, "M": 1410}


def test_dato_viejo_no_cuenta_como_reciente():
    """Un club ausente una temporada entera (hueco de la Championship) empieza como nuevo."""
    model = started(elo.Params(carry=1), PL="AB")
    model.ratings.update(A=1500, B=1700)
    model.start_season({"PL": {"A", "C"}})
    model.ratings["C"] = 1450
    model.start_season({"PL": {"A", "B"}})
    assert model.ratings["B"] == 1450


def test_entre_temporadas_se_acerca_a_la_media():
    model = started(elo.Params(carry=0.5), PL="AB")
    model.ratings.update(A=1600, B=1400)
    model.start_season({"PL": {"A", "B"}})
    assert model.ratings == {"A": 1550, "B": 1450}


def test_el_ajuste_recupera_parametros_conocidos():
    rng = np.random.default_rng(3)
    x = rng.normal(0, 0.4, 20000)
    true = elo.Curve(-0.9, 0.2, 2.5)
    p = np.array([true.probabilities(v) for v in x])
    y = [rng.choice(3, p=row) for row in p]
    fitted = elo.fit_curve(x, np.array(y))
    assert (fitted.away, fitted.home, fitted.slope) == pytest.approx((-0.9, 0.2, 2.5), abs=0.1)


def test_la_curva_favorece_a_quien_tiene_mas_puntos():
    curve = elo.Curve(-0.9, 0.2, 2.5)
    assert curve.probabilities(0.5)[0] > curve.probabilities(0)[0] > curve.probabilities(-0.5)[0]
    assert Counter(p > 0 for p in curve.probabilities(-3))[True] == 3
