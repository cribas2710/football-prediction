from datetime import datetime

import httpx

from futbol import http
from futbol.model import Match

URL = "https://api.football-data.org/v4/competitions/PL/matches"

STATUS = {
    "SCHEDULED": "scheduled", "TIMED": "scheduled",
    "IN_PLAY": "live", "PAUSED": "live", "EXTRA_TIME": "live", "PENALTY_SHOOTOUT": "live",
    "FINISHED": "finished", "AWARDED": "finished",
    "POSTPONED": "postponed", "SUSPENDED": "suspended", "CANCELLED": "cancelled",
}  # fmt: skip


def fetch(client: httpx.Client, token: str, season: str) -> dict:
    response = http.get(client, URL, {"season": season[:4]}, {"X-Auth-Token": token})
    return response.json()


def parse(data: dict, season: str, seen_at: datetime) -> list[Match]:
    matches = []
    for raw in data["matches"]:
        status = STATUS[raw["status"]]
        finished = status == "finished"
        full, half = raw["score"]["fullTime"], raw["score"]["halfTime"]
        matches.append(
            Match(
                "PL", season, raw["matchday"], raw["homeTeam"]["name"], raw["awayTeam"]["name"],
                datetime.fromisoformat(raw["utcDate"]),
                "day" if raw["status"] == "SCHEDULED" else "time",
                status,
                *((full["home"], full["away"], half["home"], half["away"], seen_at)
                  if finished else ()),
            )
        )  # fmt: skip
    return matches
