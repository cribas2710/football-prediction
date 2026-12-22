import math

import numpy as np
import pytest

from futbol import metrics

P = np.array([[0.5, 0.3, 0.2], [0.2, 0.3, 0.5]])
HOME_THEN_DRAW = np.array([0, 1])


def test_log_loss_es_el_logaritmo_de_lo_que_ocurrio():
    np.testing.assert_allclose(
        metrics.log_loss(P, HOME_THEN_DRAW), [-math.log(0.5), -math.log(0.3)])


def test_brier():
    np.testing.assert_allclose(metrics.brier(P, HOME_THEN_DRAW), [0.38, 0.78])


def test_rps_castiga_menos_fallar_por_un_empate():
    """Primera fila: ((0.5-1)^2 + (0.8-1)^2) / 2."""
    np.testing.assert_allclose(metrics.rps(P[:1], np.array([0])), [0.145])
    home = np.array([[1.0, 0, 0]] * 2)
    draw, away = metrics.rps(home, np.array([1, 2]))
    assert (draw, away) == (0.5, 1.0)


def test_intervalo_detecta_una_mejora_constante_y_no_una_nula():
    blocks = np.repeat(np.arange(50), 10)
    low, high = metrics.bootstrap_mean(np.full(500, -0.1), blocks)
    assert low == pytest.approx(-0.1) and high == pytest.approx(-0.1)
    noise = np.random.default_rng(1).normal(0, 1, 500)
    low, high = metrics.bootstrap_mean(noise - noise.mean(), blocks)
    assert low < 0 < high


def test_intervalo_remuestrea_jornadas_enteras():
    """Con partidos identicos dentro de cada jornada, la incertidumbre es la de 20 datos."""
    values = np.random.default_rng(2).normal(0, 1, 20)
    low, high = metrics.bootstrap_mean(np.repeat(values, 10), np.repeat(np.arange(20), 10))
    assert high - low > 0.6


def test_calibracion_agrupa_por_tramos():
    p = np.array([0.12, 0.18, 0.61, 0.65])
    rows = metrics.calibration(p, np.array([0, 1, 1, 1]))
    assert [(r.low, r.count) for r in rows] == [(0.1, 2), (0.6, 2)]
    assert rows[0].predicted == pytest.approx(0.15)
    assert (rows[0].observed, rows[1].observed) == (0.5, 1.0)


def test_log_loss_binario():
    p, y = np.array([0.8, 0.3]), np.array([True, False])
    np.testing.assert_allclose(metrics.binary_log_loss(p, y), [-math.log(0.8), -math.log(0.7)])
