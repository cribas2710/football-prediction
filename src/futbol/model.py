from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Match:
    """Un partido tal como lo entrega una fuente, con los nombres de esa fuente."""

    competition: str
    season: str
    matchday: int | None
    home: str
    away: str
    kickoff_at: datetime
    kickoff_precision: str
    status: str
    home_goals: int | None = None
    away_goals: int | None = None
    home_goals_ht: int | None = None
    away_goals_ht: int | None = None
    result_available_at: datetime | None = None
    # Solo al leer la historia para los modelos; las fuentes de resultados no lo dan.
    home_xg: float | None = None
    away_xg: float | None = None
