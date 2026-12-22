import re
from collections.abc import Callable
from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from futbol.model import Match

# Version fija: el mismo commit produce siempre los mismos datos.
COMMIT = "254520874b77d916d77ce64888e7889963b4efc6"
BASE_URL = f"https://raw.githubusercontent.com/openfootball/football.json/{COMMIT}/"

LONDON = ZoneInfo("Europe/London")
SEASONS = [f"{year}-{(year + 1) % 100:02}" for year in range(2010, 2026)]
# openfootball no tiene estas temporadas de la Championship.
MISSING_CHAMPIONSHIP = {"2016-17", "2017-18"}

HISTORY = [("PL", s, f"{s}/en.1.json") for s in SEASONS] + [
    ("ELC", s, f"{s}/en.2.json") for s in SEASONS if s not in MISSING_CHAMPIONSHIP
]

_MATCHDAY = re.compile(r"(?:Regular, )?Matchday (\d+)")


def load_history(read: Callable[[str], dict]) -> list[Match]:
    return [m for code, season, path in HISTORY for m in parse(read(path), code, season)]


def parse(data: dict, competition: str, season: str) -> list[Match]:
    """Solo partidos de liga: los play-offs no llevan 'Matchday N'."""
    matches = []
    for raw in data["matches"]:
        matchday = _MATCHDAY.fullmatch(raw.get("round") or "")
        if not matchday:
            continue
        day = date.fromisoformat(raw["date"])
        goals, half = _score(raw.get("score"))
        if "time" in raw:
            local = datetime.combine(day, time.fromisoformat(raw["time"]), LONDON)
            kickoff, precision = local.astimezone(UTC), "time"
        else:  # mediodia: el dia no cambia al convertir de zona horaria
            kickoff, precision = datetime.combine(day, time(12), UTC), "day"
        matches.append(
            Match(
                competition, season, int(matchday[1]), raw["team1"], raw["team2"],
                kickoff, precision, "finished" if goals else "scheduled",
                *(goals or (None, None)), *(half or (None, None)),
                # La fuente no dice cuando se supo el resultado: se asume el dia siguiente.
                datetime.combine(day + timedelta(days=1), time(), UTC) if goals else None,
            )
        )  # fmt: skip
    return matches


def _score(score: dict | list | None) -> tuple[list | None, list | None]:
    """Desde 2025-26 los 0-0 llegan como [0, 0] y el resto como {ft, ht}."""
    if score is None:
        return None, None
    if isinstance(score, list) and len(score) == 2:
        goals, half = score, None
    elif isinstance(score, dict) and "ft" in score:
        goals, half = score["ft"], score.get("ht")
    else:
        raise ValueError(f"Formato de marcador desconocido: {score}")
    if goals == [0, 0]:
        half = [0, 0]
    return goals, half
