"""Goleadores y plantillas de football-data.org para la web."""

import json
from datetime import datetime

import httpx

from futbol import http, teams
from futbol.db import ROOT

URL = "https://api.football-data.org/v4/competitions/PL/"
FILE = ROOT / "web" / "data" / "players.json"


def fetch(client: httpx.Client, token: str, season: str) -> tuple[dict, dict]:
    headers, year = {"X-Auth-Token": token}, season[:4]
    scorers = http.get(client, URL + "scorers", {"season": year, "limit": 100}, headers).json()
    return scorers, http.get(client, URL + "teams", {"season": year}, headers).json()


def parse(scorers: dict, clubs: dict) -> dict:
    aliases = teams.load_aliases()

    def club(name: str) -> str:
        if name not in aliases:
            raise teams.UnknownTeams(f"Club sin equivalencia: {name}")
        return aliases[name]

    return {
        # La fuente no aclara si una asistencia vacia es un cero, asi que se queda vacia.
        "scorers": [
            {
                "id": s["player"]["id"], "name": s["player"]["name"],
                "team": club(s["team"]["name"]), "position": s["player"]["section"],
                "played": s["playedMatches"], "goals": s["goals"], "assists": s["assists"],
                "penalties": s["penalties"],
            }
            for s in scorers["scorers"]
        ],
        "squads": {
            club(t["name"]): [
                {"id": p["id"], "name": p["name"], "position": p["position"]}
                for p in t["squad"] if p["position"]
            ]
            for t in clubs["teams"]
        },
    }  # fmt: skip


def save(data: dict, now: datetime) -> int:
    FILE.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps({"updated": now.date().isoformat(), **data}, ensure_ascii=False, indent=1)
    FILE.write_text(text + "\n", encoding="utf-8", newline="\n")
    return len(data["scorers"])
