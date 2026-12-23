"""Poisson que aprende de una mezcla de goles y xG. En prueba: solo en el registro en vivo."""

from dataclasses import dataclass

from futbol.model import Match
from futbol.models.poisson import Params, Poisson


@dataclass(frozen=True)
class XgParams(Params):
    """Elegidos con 2021-22 y 2022-23, y medidos en 2023-24 y 2024-25."""

    half_life: float = 180
    goals_weight: float = 0.3  # el resto es xG

    # Punto de partida de goles / xG hasta tener partidos: esta fuente infla el xG.
    prior_goals: float = 800
    prior_xg: float = 1000


class PoissonXg(Poisson):
    def __init__(self, params: XgParams = XgParams()) -> None:  # noqa: B008 (inmutable)
        super().__init__(params)
        self.goals, self.xg = params.prior_goals, params.prior_xg

    def observe(self, match: Match) -> None:
        """Sin xG (Championship o antes de 2021-22) aprende solo de los goles."""
        super().observe(match)
        if match.home_xg is None or match.away_xg is None:
            return
        # Escala conocida antes de este partido, para no mirar al futuro.
        scale, weight = self.goals / self.xg, self.params.goals_weight
        for i, xg in ((-2, match.home_xg), (-1, match.away_xg)):
            *start, goals, day = self.rows[i]
            self.rows[i] = (*start, weight * goals + (1 - weight) * scale * xg, day)
        self.goals += match.home_goals + match.away_goals
        self.xg += match.home_xg + match.away_xg
