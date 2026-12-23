"""Estadisticas avanzadas de jugador, de FPL-Core-Insights.

El detalle por partido se guarda en la zona privada; la web solo recibe totales de temporada.
"""

import csv
import io
import json
import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime

import httpx
import psycopg
from psycopg.types.json import Jsonb

from futbol import http, players, teams
from futbol.db import ROOT

SOURCE = "fpl-core-insights"
URL = "https://raw.githubusercontent.com/olbauday/FPL-Core-Insights/main/data/"
ALIASES = ROOT / "data" / "player_aliases.csv"
ROUNDS = 38
POSITION = {
    "Goalkeeper": "Goalkeeper", "Defender": "Defence", "Midfielder": "Midfield",
    "Forward": "Offence",
}  # fmt: skip
TOTALS = {
    "goals": "goals", "penalties": "penalties_scored", "assists": "assists",
    "shots": "total_shots", "shots_on_target": "shots_on_target",
    "chances_created": "chances_created", "xg": "xg", "xa": "xa",
}  # fmt: skip
Rows = list[dict[str, str]]


@dataclass
class Data:
    players: Rows
    teams: Rows
    matches: Rows = field(default_factory=list)
    lines: Rows = field(default_factory=list)


@dataclass(frozen=True)
class Result:
    players: int
    matches: int
    skipped: list[str]
    unknown: list[str]


def read(text: str) -> Rows:
    return list(csv.DictReader(io.StringIO(text.removeprefix("\ufeff"))))


def finished(match: dict[str, str]) -> bool:
    return match["finished"].lower() == "true"


def fetch(client: httpx.Client, season: str) -> Data:
    base = f"{URL}{season[:4]}-{int(season[:4]) + 1}/"

    def file(path: str) -> Rows:
        response = http.get(client, base + path)
        return read(response.content.decode("utf-8"))

    data = Data(file("players.csv"), file("teams.csv"))
    for number in range(1, ROUNDS + 1):
        folder = f"By%20Tournament/Premier%20League/GW{number}/"
        try:
            matches = file(folder + "matches.csv")
        except http.ApiError as error:
            if str(error).endswith("HTTP 404"):  # jornada aun sin publicar
                break
            raise
        data.matches += matches
        if any(map(finished, matches)):
            data.lines += file(folder + "playermatchstats.csv")
    return data


LETTERS = str.maketrans({
    "ø": "o", "ß": "ss", "ı": "i", "đ": "d", "ł": "l", "æ": "ae", "-": " ", "'": None, "’": None,
})  # fmt: skip


def words(name: str) -> set[str]:
    plain = unicodedata.normalize("NFKD", name.lower().translate(LETTERS))
    return set(re.sub(r"[^a-z ]", "", plain).split())


def load_aliases() -> dict[int, int]:
    with ALIASES.open(encoding="utf-8", newline="") as file:
        return {int(r["player_code"]): int(r["football_data_id"]) for r in csv.DictReader(file)}


def identify(
    rows: Rows, clubs: dict[str, str], known: dict, aliases: dict[int, int]
) -> dict[int, dict]:
    """Ficha de football-data.org de cada jugador. Con dudas no se une: nunca se adivina.

    `clubs`: codigo de equipo a nombre. `known`: contenido de players.json.
    """
    people = {p["id"]: p | {"team": team} for team, squad in known["squads"].items() for p in squad}
    for s in known["scorers"]:
        people[s["id"]] = {k: s[k] for k in ("id", "name", "position", "team")}
    keys = {id_: words(p["name"]) for id_, p in people.items()}
    found = {}
    for row in rows:
        code = int(row["player_code"])
        if code in aliases:
            if aliases[code] in people:
                found[code] = people[aliases[code]]
            continue
        full = words(f"{row['first_name']} {row['second_name']} {row['web_name']}")
        fits = [
            i for i, p in people.items()
            if p["team"] == clubs[row["team_code"]] and keys[i] and keys[i] <= full
        ]  # fmt: skip
        if len(fits) == 1:
            found[code] = people[fits[0]]
    # Dos jugadores no pueden ser la misma persona: se descartan los dos.
    ids = [p["id"] for p in found.values()]
    return {code: p for code, p in found.items() if ids.count(p["id"]) == 1}


def short_name(row: dict[str, str]) -> str:
    """Para quien no tiene ficha: "Oli" + "McBurnie", sin iniciales como "N.Jackson"."""
    first, last = row["first_name"].split()[0], row["web_name"].split(".")[-1].strip()
    return last if first == last or not last else f"{first} {last}"


def totals(lines: Rows) -> dict:
    """Suma de la temporada. Quien jugo y tiene la casilla vacia hizo cero.

    Comprobado: las sumas de tiros cuadran con las de los equipos y los vacios de goles y
    asistencias son de porteros. En xA falta algun partido suelto, asi que puede quedarse corta.
    """
    result = {name: sum(float(r[k] or 0) for r in lines) for name, k in TOTALS.items()}
    whole = {k: int(v) for k, v in result.items() if k not in ("xg", "xa")}
    return whole | {
        "played": len(lines), "minutes": int(sum(float(r["minutes_played"]) for r in lines)),
        "xg": round(result["xg"], 2), "xa": round(result["xa"], 2),
    }  # fmt: skip


def save(conn: psycopg.Connection, data: Data, season: str, known: dict, now: datetime) -> Result:
    names = {t["code"]: t["name"] for t in data.teams}
    ids = teams.resolve(conn, SOURCE, names.values())
    club_id = {code: ids[name] for code, name in names.items()}
    official = dict(
        conn.execute("select id, name from teams where id = any(%s)", [[*ids.values()]])
    )
    ours = {
        (home, away): (id_, status, goals, against, kickoff, season_id)
        for id_, home, away, status, goals, against, kickoff, season_id in conn.execute(
            "select m.id, home_team_id, away_team_id, status, home_goals, away_goals, kickoff_at,"
            " season_id from matches m join seasons s on s.id = m.season_id"
            " join competitions c on c.id = s.competition_id where c.code = 'PL' and s.label = %s",
            [season],
        )
    }
    match_ids, skipped, through, season_id = {}, [], None, None
    for m in filter(finished, data.matches):
        home, away = (str(int(float(m[k]))) for k in ("home_team", "away_team"))
        row = ours.get((club_id[home], club_id[away]))
        score = (int(float(m["home_score"])), int(float(m["away_score"])))
        # Solo entran partidos con el mismo marcador que el nuestro.
        if not row or row[1] != "finished" or row[2:4] != score:
            skipped.append(f"{names[home]} - {names[away]}")
            continue
        match_ids[m["match_id"]], season_id = row[0], row[5]
        through = max(through or row[4], row[4])
    codes = {p["player_id"]: int(p["player_code"]) for p in data.players}
    lines = [
        r for r in data.lines
        if r["match_id"] in match_ids and float(r["minutes_played"] or 0) > 0
    ]  # fmt: skip
    if not lines:
        raise http.ApiError(f"{SOURCE}: ningun partido utilizable")
    by_player = defaultdict(list)
    for r in lines:
        by_player[codes[r["player_id"]]].append(r)
    active = [p for p in data.players if int(p["player_code"]) in by_player]
    clubs = {code: official[id_] for code, id_ in club_id.items()}
    people = identify(active, clubs, known, load_aliases())
    rows = []
    for p in active:
        code = int(p["player_code"])
        person = people.get(code)
        rows.append(totals(by_player[code]) | {
            "season_id": season_id, "player_code": code, "team_id": club_id[p["team_code"]],
            "football_data_id": person and person["id"],
            "name": person["name"] if person else short_name(p),
            "position": person["position"] if person else POSITION[p["position"]],
            "through": through,
        })  # fmt: skip
    columns = list(rows[0])
    with conn.transaction(), conn.cursor() as cursor:
        cursor.execute(
            "delete from internal.player_match_stats where match_id = any(%s)",
            [[*match_ids.values()]],
        )
        cursor.executemany(
            "insert into internal.player_match_stats (match_id, player_code, stats, loaded_at)"
            " values (%s, %s, %s, %s)",
            [
                (match_ids[r["match_id"]], codes[r["player_id"]],
                 Jsonb({k: v for k, v in r.items() if v not in ("", None)}), now)
                for r in lines
            ],
        )  # fmt: skip
        cursor.execute("delete from player_stats where season_id = %s", [season_id])
        cursor.executemany(
            f"insert into player_stats ({', '.join(columns)})"
            f" values ({', '.join(f'%({c})s' for c in columns)})",
            rows,
        )
    unknown = [short_name(p) for p in active if int(p["player_code"]) not in people]
    return Result(len(rows), len(match_ids), skipped, unknown)


def load_known() -> dict:
    return json.loads(players.FILE.read_text(encoding="utf-8"))
