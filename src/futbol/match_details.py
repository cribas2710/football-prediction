"""Tiros, alineaciones y jugadores de un partido, a partir de las respuestas de PitchAPI."""

import csv
from collections import Counter
from dataclasses import dataclass

import psycopg

from futbol.db import ROOT
from futbol.player_stats import words

ALIASES = ROOT / "data" / "pitchapi_aliases.csv"
OUTCOME = {"Goal": "goal", "AttemptSaved": "saved", "Miss": "missed", "Post": "post"}
SIDES = ("home", "away")


@dataclass(frozen=True)
class Details:
    names: dict[str, str]
    lineups: list[dict]
    players: list[dict]
    shots: list[dict]


def _shots(data: dict, sides: dict[str, int]) -> list[dict]:
    shots = [s for period in data["periods"] for s in period["shots"]]
    return [
        {
            "number": number, "side": sides[s["team_id"]], "footballer_id": s["player"]["id"],
            "minute": s["minute"], "added": s.get("minute_added"), "x": s["x"], "y": s["y"],
            "xg": s["expected_goals"],
            "outcome": "blocked" if s.get("is_blocked") else OUTCOME[s["event_type"]],
            "body": s["shot_type"], "situation": s["situation"],
            "own_goal": bool(s.get("is_own_goal")),
        }
        for number, s in enumerate(shots, 1)
    ]  # fmt: skip


def score(shots: list[dict]) -> list[int]:
    """Un gol en propia puerta figura con el equipo de quien lo marca y cuenta para el otro."""
    goals = Counter(s["side"] ^ s["own_goal"] for s in shots if s["outcome"] == "goal")
    return [goals[0], goals[1]]


def _top(entry: dict) -> dict:
    return {
        s["key"]: s["stat"]["value"]
        for group in entry["stats"]
        if group["key"] == "top_stats"
        for s in group["stats"].values()
    }


def parse(shots: dict, lineups: dict, players: list[dict], goals: list[int]) -> Details | None:
    """None si falta algo o los goles no cuadran con el marcador."""
    sides = {lineups[f"{side}_team"]["id"]: i for i, side in enumerate(SIDES)}
    taken = _shots(shots, sides)
    if score(taken) != goals:
        return None
    entries = {p["player"]["id"]: p for p in players}
    names = {id_: p["player"]["name"] for id_, p in entries.items()}
    listed = {}
    for i, side in enumerate(SIDES):
        lineup = lineups[side]
        starters = lineup["starters"] or []
        if not lineup["confirmed"] or not lineup["formation"] or len(starters) != 11:
            return None
        for p in [*starters, *(lineup["subs"] or [])]:
            starter = p in starters
            names[p["player_id"]] = p["name"]
            listed[p["player_id"]] = {
                "side": i, "number": int(p["shirt_number"]) if p["shirt_number"] else None,
                "starter": starter, "captain": p["is_captain"],
                "x": p["pitch_x"] if starter else None, "y": p["pitch_y"] if starter else None,
            }  # fmt: skip
    empty = {"number": None, "starter": False, "captain": False, "x": None, "y": None}
    rows = []
    for id_ in names:
        entry = entries.get(id_)
        top = _top(entry) if entry else {}
        own = [s for s in taken if s["footballer_id"] == id_ and not s["own_goal"]]
        row = listed.get(id_) or empty | {"side": sides[entry["team_id"]]}
        if row["starter"] and not top:
            return None
        rows.append(row | {
            "footballer_id": id_, "played": bool(top), "minutes": top.get("minutes_played"),
            "assists": top.get("assists"), "xa": top.get("expected_assists"),
            "goals": sum(s["outcome"] == "goal" for s in own), "shots": len(own),
            "xg": sum(s["xg"] for s in own),
        })  # fmt: skip
    if any(s["footballer_id"] not in names for s in taken):
        return None
    sheets = [
        {"side": i, "formation": lineups[side]["formation"],
         "coach": (lineups[side].get("coach") or {}).get("name")}
        for i, side in enumerate(SIDES)
    ]  # fmt: skip
    return Details(names, sheets, rows, taken)


def save(conn: psycopg.Connection, match_id: int, pair: tuple[int, int], details: Details) -> None:
    """Sustituye lo guardado del partido. `pair`: nuestros ids de local y visitante."""
    with conn.cursor() as cursor:
        cursor.executemany(
            "insert into footballers (id, name) values (%s, %s)"
            " on conflict (id) do update set name = excluded.name",
            list(details.names.items()),
        )
        for table, rows in (
            ("match_shots", details.shots),
            ("match_players", details.players),
            ("match_lineups", details.lineups),
        ):
            cursor.execute(f"delete from {table} where match_id = %s", [match_id])
            columns = [c for c in rows[0] if c != "side"] if rows else []
            if rows:
                cursor.executemany(
                    f"insert into {table} (match_id, team_id, {', '.join(columns)})"
                    f" values (%s, %s, {', '.join(['%s'] * len(columns))})",
                    [[match_id, pair[r["side"]], *(r[c] for c in columns)] for r in rows],
                )


def load_aliases() -> dict[str, int]:
    with ALIASES.open(encoding="utf-8", newline="") as file:
        return {r["footballer_id"]: int(r["player_code"]) for r in csv.DictReader(file)}


def link(conn: psycopg.Connection, season: str, aliases: dict[str, int]) -> list[str]:
    """Une cada jugador con su ficha de player_stats. Devuelve quien jugo y quedo sin unir."""
    known: dict[int, list[tuple[int, set[str]]]] = {}
    for code, team_id, name in conn.execute(
        "select player_code, team_id, p.name from player_stats p"
        " join seasons s on s.id = p.season_id where s.label = %s",
        [season],
    ):
        known.setdefault(team_id, []).append((code, words(name)))
    codes = {code for people in known.values() for code, _ in people}
    found: dict[str, int] = {}
    people = conn.execute(
        "select distinct on (f.id) f.id, f.name, p.team_id,"
        " bool_or(p.played) over (partition by f.id)"
        " from footballers f join match_players p on p.footballer_id = f.id"
        " join matches m on m.id = p.match_id join seasons s on s.id = m.season_id"
        " where s.label = %s order by f.id, m.kickoff_at desc",
        [season],
    ).fetchall()
    for id_, name, team_id, _ in people:
        if id_ in aliases:
            if aliases[id_] in codes:
                found[id_] = aliases[id_]
            continue
        mine, team = words(name), known.get(team_id, [])
        fits = [c for c, theirs in team if theirs == mine] or [
            c for c, theirs in team if theirs and mine and (theirs <= mine or mine <= theirs)
        ]
        if len(fits) == 1:
            found[id_] = fits[0]
    # Dos jugadores no pueden ser la misma persona: se descartan los dos.
    times = Counter(found.values())
    found = {id_: code for id_, code in found.items() if times[code] == 1}
    with conn.transaction(), conn.cursor() as cursor:
        cursor.executemany(
            "update footballers set player_code = %s where id = %s",
            [(found.get(id_), id_) for id_, *_ in people],
        )
    return sorted(name for id_, name, _, played in people if played and id_ not in found)
