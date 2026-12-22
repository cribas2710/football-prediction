"""Avance temporal: cada partido se predice solo con lo que ya se sabia en su hora de corte."""

from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import timedelta
from typing import Protocol

from futbol.model import Match

DAY_BEFORE = timedelta(hours=24)


@dataclass(frozen=True)
class Forecast:
    outcome: tuple[float, float, float]  # local, empate, visitante
    over25: float | None = None
    btts: float | None = None


@dataclass(frozen=True)
class Prediction(Forecast):
    match: Match | None = None


class Model(Protocol):
    def start_season(self, divisions: dict[str, set[str]]) -> None: ...
    def predict(self, home: str, away: str) -> Forecast: ...
    def observe(self, match: Match) -> None: ...


def walk_forward(
    model: Model, matches: Iterable[Match], cutoff: timedelta = DAY_BEFORE
) -> list[Prediction]:
    """`predict` recibe solo los nombres: el modelo no puede ver el marcador por error."""
    divisions: dict[str, dict[str, set]] = defaultdict(lambda: defaultdict(set))
    events = []
    for m in matches:
        divisions[m.season][m.competition] |= {m.home, m.away}
        if m.competition == "PL":
            events.append((m.kickoff_at - cutoff, 1, m))
        if m.status == "finished":
            events.append((m.result_available_at, 0, m))
    # A igual hora, primero los resultados: ya estaban disponibles.
    events.sort(key=lambda e: (e[0], e[1], e[2].kickoff_at, e[2].home))

    predictions, season = [], ""
    for _, is_prediction, m in events:
        if m.season != season:
            if m.season < season:
                raise ValueError(f"Un partido de {m.season} llega con {season} ya empezada")
            season = m.season
            model.start_season(dict(divisions[season]))
        if is_prediction:
            f = model.predict(m.home, m.away)
            predictions.append(Prediction(f.outcome, f.over25, f.btts, m))
        else:
            model.observe(m)
    return predictions
