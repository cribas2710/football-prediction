import math
from dataclasses import dataclass
from datetime import datetime

import numpy as np

from futbol.model import Match
from futbol.models.walk import Forecast

MAX_GOALS = 10
MIN_WEIGHT = 0.02  # por debajo, un partido ya no influye y solo hace mas lento el calculo


@dataclass(frozen=True)
class Params:
    """Valores elegidos con `backtest --tune`, solo con 2013-14 a 2020-21."""

    half_life: float = 270  # dias en que un partido pierde la mitad de su peso
    ridge: float = 1  # cuanto se acerca un equipo con pocos datos a la media de su division
    gap: float = 0.6  # distancia inicial entre Premier y Championship, en ataque y en defensa


def score_matrix(home: float, away: float) -> np.ndarray:
    """Probabilidad de cada marcador: filas, goles del local; columnas, del visitante."""
    goals = np.arange(MAX_GOALS + 1)
    factorial = np.array([math.factorial(g) for g in goals], dtype=float)
    matrix = np.outer(home**goals / factorial, away**goals / factorial)
    return matrix / matrix.sum()


def markets(matrix: np.ndarray, goals: tuple[float, float] | None = None) -> Forecast:
    """Todo sale de la misma matriz, asi que los mercados nunca se contradicen."""
    home, away = np.indices(matrix.shape)
    return Forecast(
        (
            float(matrix[home > away].sum()),
            float(matrix[home == away].sum()),
            float(matrix[home < away].sum()),
        ),
        over25=float(matrix[home + away > 2].sum()),
        btts=float(matrix[1:, 1:].sum()),
        goals=goals,
        matrix=matrix,
    )


class Poisson:
    """log(goles) = nivel de la division + localia + ataque propio - defensa rival.

    Se ajusta por maxima verosimilitud con los partidos recientes de ambas divisiones."""

    learns_from_predictions = False

    def __init__(self, params: Params = Params()) -> None:  # noqa: B008 (inmutable)
        self.params = params
        self.teams: dict[str, int] = {}
        self.center: list[float] = []  # nivel esperado de cada equipo segun su division
        # Una fila por equipo y partido: ataca, defiende, es local, division, goles, dia.
        self.rows: list[tuple[int, int, int, int, int, float]] = []
        self.stale = True
        self.level, self.home = np.zeros(2), 0.0
        self.attack = self.defence = np.zeros(0)

    def start_season(self, divisions: dict[str, set[str]]) -> None:
        for division, teams in divisions.items():
            for team in sorted(teams):
                if team not in self.teams:
                    self.teams[team] = len(self.teams)
                    self.center.append(0)
                side = 1 if division == "PL" else -1
                self.center[self.teams[team]] = side * self.params.gap / 2
        self.stale = True

    def observe(self, match: Match) -> None:
        home, away = self.teams[match.home], self.teams[match.away]
        division = 0 if match.competition == "PL" else 1
        day = _day(match.kickoff_at)
        self.rows.append((home, away, 1, division, match.home_goals, day))
        self.rows.append((away, home, 0, division, match.away_goals, day))
        self.stale = True

    def predict(self, home: str, away: str) -> Forecast:
        if self.stale:
            self._fit()
        h, a = self.teams[home], self.teams[away]
        goals = (
            math.exp(self.level[0] + self.home + self.attack[h] - self.defence[a]),
            math.exp(self.level[0] + self.attack[a] - self.defence[h]),
        )
        return markets(score_matrix(*goals), goals)

    def _fit(self) -> None:
        """Newton. Parametros: nivel de cada division, localia, ataques y defensas."""
        n = len(self.teams)
        size = 3 + 2 * n
        center = np.concatenate([[math.log(1.2), math.log(1.2), 0.25], self.center, self.center])
        penalty = np.concatenate([[1.0, 1.0, 1.0], np.full(2 * n, self.params.ridge)])
        theta = center.copy()
        if len(self.attack):  # parte de la solucion anterior: converge en pocos pasos
            known = len(self.attack)
            theta[:3] = [*self.level, self.home]
            theta[3 : 3 + known] = self.attack
            theta[3 + n : 3 + n + known] = self.defence

        data = np.array(self.rows, dtype=float).reshape(-1, 6)
        if len(data):
            weight = 0.5 ** ((data[:, 5].max() - data[:, 5]) / self.params.half_life)
            data, weight = data[weight > MIN_WEIGHT], weight[weight > MIN_WEIGHT]
            attack, defence, at_home, division = data[:, :4].astype(int).T
            columns = np.stack([division, np.full(len(data), 2), 3 + attack, 3 + n + defence])
            signs = np.stack([np.ones(len(data)), at_home, np.ones(len(data)),
                              -np.ones(len(data))])  # fmt: skip
            pairs = [(i, j) for i in range(4) for j in range(i, 4)]
            cells = np.concatenate([columns[i] * size + columns[j] for i, j in pairs])
            products = np.stack([signs[i] * signs[j] for i, j in pairs])
            for _ in range(50):
                rate = weight * np.exp((theta[columns] * signs).sum(axis=0))
                error = signs * (weight * data[:, 4] - rate)
                gradient = np.bincount(columns.ravel(), error.ravel(), size)
                gradient -= penalty * (theta - center)
                # Solo la mitad superior; la inferior es su reflejo.
                half = np.bincount(cells, (rate * products).ravel(), size * size)
                half = half.reshape(size, size)
                hessian = half + half.T
                np.fill_diagonal(hessian, half.diagonal() + penalty)
                step = np.linalg.solve(hessian, gradient)
                theta += np.clip(step, -1, 1)
                if np.abs(step).max() < 1e-5:
                    break  # Newton converge al cuadrado: el error restante es minimo
            else:
                raise RuntimeError("El ajuste de Poisson no converge")
        self.level, self.home = theta[:2], float(theta[2])
        self.attack, self.defence = theta[3 : 3 + n], theta[3 + n :]
        self.stale = False


def _day(when: datetime) -> float:
    return when.timestamp() / 86400
