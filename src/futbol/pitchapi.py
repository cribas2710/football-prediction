"""Metricas de equipo, tiros y alineaciones de PitchAPI, partido a partido."""

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timedelta

import httpx
import psycopg
from psycopg.types.json import Jsonb

from futbol import http, match_details, teams

SOURCE = "pitchapi"
URL = "https://api.pitchapi.dev/v1"
# Se vuelve a pedir un partido hasta dos dias despues: la fuente puede corregirlo.
SETTLED = timedelta(days=2)
# Nuestra columna: clave de la fuente en las estadisticas del partido.
STATS = {
    "xg": "expected_goals",
    "xg_set_piece": "expected_goals_set_play",
    "xg_on_target": "expected_goals_on_target",
    "possession": "BallPossesion",
}
# Nuestra columna: grupo y campo en las metricas avanzadas.
ADVANCED = {
    "field_tilt": ("territory", "field_tilt"),
    "opponent_passes": ("defending", "opponent_passes"),
    "defensive_actions": ("defending", "defensive_actions"),
    "progressive_passes": ("passing", "progressive_passes"),
    "direct_attacks": ("tempo", "direct_attacks"),
}
COLUMNS = (*STATS, *ADVANCED)
ANSWERS = ("advanced", "stats", "shots", "lineups", "players")


@dataclass(frozen=True)
class Result:
    loaded: int
    skipped: list[str]
    late: int  # terminados hace mas de dos dias y todavia sin datos
    unknown: list[str]  # jugaron y no sabemos quienes son en player_stats


def metrics(advanced: dict, stats: dict) -> list[dict[str, float]] | None:
    """Local y visitante, o None si falta alguna cifra."""
    ids = [stats[side]["id"] for side in ("home_team", "away_team")]
    if [t["team"]["id"] for t in advanced["teams"]] != ids:
        return None
    items = {
        item["key"]: item
        for period in stats["periods"]
        if period["period"] == "All"
        for group in period["groups"]
        for item in group["items"]
    }
    result = []
    for team, side in zip(advanced["teams"], ("home", "away"), strict=True):
        values = {column: items.get(key, {}).get(side) for column, key in STATS.items()}
        values |= {c: (team.get(group) or {}).get(key) for c, (group, key) in ADVANCED.items()}
        if any(v in (None, "") for v in values.values()) or not values["defensive_actions"]:
            return None
        result.append({column: float(value) for column, value in values.items()})
    return result


def load(
    conn: psycopg.Connection, client: httpx.Client, key: str, season: str, now: datetime
) -> Result:
    def get(path: str, params: dict | None = None) -> dict:
        response = http.get(client, URL + path, params, {"X-API-KEY": key})
        return response.json()["data"]

    def details(match_id: str) -> dict | None:
        try:
            return {name: get(f"/matches/{match_id}/{name}") for name in ANSWERS}
        except http.ApiError:
            return None  # se reintenta al dia siguiente; si dura, cuenta como retraso

    [league] = [
        x["id"]
        for x in get("/leagues")["leagues"]
        if (x["name"], x["country_code"]) == ("Premier League", "ENG")
    ]
    years = f"{season[:4]}/{int(season[:4]) + 1}"
    theirs = get(f"/leagues/{league}/matches", {"season": years})["matches"]
    names = {m[side]["name"] for m in theirs for side in ("home_team", "away_team")}
    ids = teams.resolve(conn, SOURCE, names)
    ours = {
        (home, away): (id_, goals, loaded_at is not None and loaded_at >= kickoff + SETTLED)
        for id_, home, away, *goals, kickoff, loaded_at in conn.execute(
            "select m.id, home_team_id, away_team_id, home_goals, away_goals, m.kickoff_at,"
            " case when p.shots is not null then p.loaded_at end"
            " from matches m join seasons s on s.id = m.season_id"
            " join competitions c on c.id = s.competition_id"
            " left join internal.pitchapi_matches p on p.match_id = m.id"
            " where c.code = 'PL' and s.label = %s and m.status = 'finished'",
            [season],
        )
    }
    wanted, skipped = [], []
    for m in theirs:
        pair = tuple(ids[m[side]["name"]] for side in ("home_team", "away_team"))
        title = f"{m['home_team']['name']} - {m['away_team']['name']}"
        match = ours.get(pair)
        if not match or match[1] != [m["score_home"], m["score_away"]]:
            skipped.append(title)
        elif not match[2]:
            wanted.append((match[0], pair, title, match[1], m["id"]))
    with ThreadPoolExecutor(4) as pool:
        answers = list(pool.map(lambda w: details(w[4]), wanted))
    loaded = 0
    for (match_id, pair, title, goals, _), answer in zip(wanted, answers, strict=True):
        sides = answer and metrics(answer["advanced"], answer["stats"])
        found = sides and match_details.parse(
            answer["shots"], answer["lineups"], answer["players"], goals
        )
        if not found:
            skipped.append(title)
            continue
        with conn.transaction():
            _save(conn, match_id, pair, sides, answer, now)
            match_details.save(conn, match_id, pair, found)
        loaded += 1
    [late] = conn.execute(
        "select count(*) from matches m join seasons s on s.id = m.season_id"
        " join competitions c on c.id = s.competition_id"
        " where c.code = 'PL' and s.label = %s and m.status = 'finished' and m.kickoff_at < %s"
        " and not exists (select from match_lineups l where l.match_id = m.id)",
        [season, now - SETTLED],
    ).fetchone()
    unknown = match_details.link(conn, season, match_details.load_aliases())
    return Result(loaded, skipped, late, unknown)


def _save(conn, match_id: int, pair: tuple, sides: list[dict], answer: dict, now) -> None:
    conn.execute(
        f"insert into internal.pitchapi_matches (match_id, {', '.join(ANSWERS)}, loaded_at)"
        f" values (%s, {', '.join(['%s'] * len(ANSWERS))}, %s)"
        " on conflict (match_id) do update set "
        + ", ".join(f"{c} = excluded.{c}" for c in (*ANSWERS, "loaded_at")),
        [match_id, *(Jsonb(answer[name]) for name in ANSWERS), now],
    )
    for team_id, values in zip(pair, sides, strict=True):
        conn.execute(
            f"insert into team_match_metrics (match_id, team_id, {', '.join(COLUMNS)})"
            f" values (%s, %s, {', '.join(['%s'] * len(COLUMNS))})"
            " on conflict (match_id, team_id) do update set "
            + ", ".join(f"{c} = excluded.{c}" for c in COLUMNS),
            [match_id, team_id, *(values[c] for c in COLUMNS)],
        )
