import math
from dataclasses import dataclass

import numpy as np
from scipy.optimize import minimize

from futbol.model import Match
from futbol.models.walk import Forecast

MIN_FIT = 380  # una temporada de Premier antes de ajustar la curva


@dataclass(frozen=True)
class Params:
    """Valores elegidos con `backtest --tune`, solo con 2013-14 a 2020-21."""

    k: float = 15  # puntos en juego por partido
    home: float = 40  # ventaja de jugar en casa, en puntos
    carry: float = 0.85  # cuanto se conserva de una temporada a otra
    gap: float = 200  # diferencia inicial entre Premier y Championship
    margin: bool = True  # las goleadas mueven mas puntos


def _logistic(x: float) -> float:
    return 1 / (1 + math.exp(-x))


@dataclass(frozen=True)
class Curve:
    """Convierte la diferencia de puntos en local, empate y visitante (logit ordenado)."""

    away: float
    home: float
    slope: float

    def probabilities(self, x: float) -> tuple[float, float, float]:
        away = _logistic(self.away - self.slope * x)
        not_home = _logistic(self.home - self.slope * x)
        return 1 - not_home, not_home - away, away


DEFAULT_CURVE = Curve(-0.9, 0.2, 2.0)


def fit_curve(x: np.ndarray, y: np.ndarray) -> Curve:
    """Maxima verosimilitud. y: 0 local, 1 empate, 2 visitante."""

    def loss(params: np.ndarray) -> float:
        away_cut, log_width, slope = params
        away = 1 / (1 + np.exp(slope * x - away_cut))
        not_home = 1 / (1 + np.exp(slope * x - away_cut - np.exp(log_width)))
        p = np.choose(y, [1 - not_home, not_home - away, away])
        return -np.log(np.maximum(p, 1e-12)).mean()

    start = [DEFAULT_CURVE.away, math.log(DEFAULT_CURVE.home - DEFAULT_CURVE.away),
             DEFAULT_CURVE.slope]  # fmt: skip
    away_cut, log_width, slope = minimize(loss, start, method="BFGS").x
    return Curve(float(away_cut), float(away_cut + math.exp(log_width)), float(slope))


class Elo:
    learns_from_predictions = True  # de ellas sale la curva

    def __init__(self, params: Params = Params()) -> None:  # noqa: B008 (inmutable)
        self.params = params
        self.ratings: dict[str, float] = {}
        self.divisions: dict[str, set[str]] = {}
        self.curve = DEFAULT_CURVE
        self.pending: dict[tuple[str, str], float] = {}
        self.x: list[float] = []
        self.y: list[int] = []

    def start_season(self, divisions: dict[str, set[str]]) -> None:
        """Acerca a cada equipo a la media de su division y coloca a los recien llegados."""
        previous = self.divisions
        means = {d: self._mean(teams) for d, teams in previous.items()}
        for d, teams in previous.items():
            for t in teams:
                self.ratings[t] = means[d] + self.params.carry * (self.ratings[t] - means[d])

        known = set().union(*previous.values()) if previous else set()
        ratings = {}
        for d, teams in divisions.items():
            departed = previous.get(d, set()) - teams
            if departed:  # quien llega sustituye a quien se fue
                newcomer = self._mean(departed)
            else:
                newcomer = means.get("PL", 1500) - (self.params.gap if d != "PL" else 0)
            for t in teams:
                ratings[t] = self.ratings[t] if t in known else newcomer
        # Quien falta una temporada pierde su puntuacion: ya no es reciente.
        self.ratings, self.divisions, self.pending = ratings, divisions, {}
        if len(self.x) >= MIN_FIT:
            self.curve = fit_curve(np.array(self.x), np.array(self.y))

    def predict(self, home: str, away: str) -> Forecast:
        x = (self.ratings[home] - self.ratings[away]) / 400
        self.pending[home, away] = x
        return Forecast(self.curve.probabilities(x))

    def observe(self, match: Match) -> None:
        goals = match.home_goals - match.away_goals
        outcome = 0 if goals > 0 else 1 if goals == 0 else 2
        x = self.pending.pop((match.home, match.away), None)
        if x is not None:  # la curva aprende de la diferencia que se conocia al predecir
            self.x.append(x)
            self.y.append(outcome)
        gap = self.ratings[match.home] + self.params.home - self.ratings[match.away]
        expected = 1 / (1 + 10 ** (-gap / 400))
        size = math.log2(abs(goals) + 1) if self.params.margin and goals else 1
        change = self.params.k * size * ((1, 0.5, 0)[outcome] - expected)
        self.ratings[match.home] += change
        self.ratings[match.away] -= change

    def _mean(self, teams: set[str]) -> float:
        return sum(self.ratings[t] for t in teams) / len(teams)
