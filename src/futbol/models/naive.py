from futbol.model import Match
from futbol.models.walk import Forecast


class Naive:
    """Referencia minima: lo que ha pasado en la liga hasta hoy, sin mirar los equipos."""

    learns_from_predictions = False

    def __init__(self) -> None:
        self.outcomes = [1, 1, 1]  # un partido de cada resultado, para no dar nunca un 0%
        self.over25 = [1, 1]
        self.btts = [1, 1]

    def start_season(self, divisions: dict[str, set[str]]) -> None:
        pass

    def predict(self, home: str, away: str) -> Forecast:
        total = sum(self.outcomes)
        return Forecast(
            tuple(n / total for n in self.outcomes),
            self.over25[1] / sum(self.over25),
            self.btts[1] / sum(self.btts),
        )

    def observe(self, match: Match) -> None:
        if match.competition != "PL":
            return
        home, away = match.home_goals, match.away_goals
        self.outcomes[0 if home > away else 1 if home == away else 2] += 1
        self.over25[home + away > 2] += 1
        self.btts[home > 0 and away > 0] += 1
