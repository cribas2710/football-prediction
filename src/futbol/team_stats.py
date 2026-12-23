"""xG por equipo y partido, de los archivos de Ben Griffis. Uso interno: no sale en la web."""

import csv
import io
import re
from dataclasses import dataclass
from datetime import datetime, timedelta

import httpx
import psycopg
from psycopg.types.json import Jsonb

from futbol import http, teams

SOURCE = "ben-griffis"
URL = "https://raw.githubusercontent.com/griffisben/Post_Match_App/main/Stat_Files/"
FIRST = 2021  # primera temporada disponible
LATE = timedelta(days=7)
TITLE = re.compile(r"(.+?) (\d+)-(\d+) (.+)")  # "Arsenal 3-2 Manchester United"
Rows = list[dict[str, str]]


@dataclass(frozen=True)
class Result:
    matches: int
    skipped: list[str]
    late: int  # terminados hace mas de una semana y todavia sin xG


def fetch(client: httpx.Client, season: str) -> Rows:
    response = http.get(client, f"{URL}Premier%20League%20{season[2:]}.csv")
    return list(csv.DictReader(io.StringIO(response.content.decode("utf-8-sig"))))


def pending(conn: psycopg.Connection, current: str) -> list[str]:
    """La temporada actual siempre; las anteriores, solo si aun no estan guardadas."""
    done = {
        label
        for (label,) in conn.execute(
            "select distinct s.label from internal.team_match_stats t"
            " join matches m on m.id = t.match_id join seasons s on s.id = m.season_id"
        )
    }
    past = [f"{y}-{(y + 1) % 100:02}" for y in range(FIRST, int(current[:4]))]
    return [s for s in past if s not in done] + [current]


def save(conn: psycopg.Connection, rows: Rows, season: str, now: datetime) -> Result:
    ids = teams.resolve(conn, SOURCE, {r["Team"] for r in rows})
    ours = {
        (home, away): (id_, goals)
        for id_, home, away, *goals in conn.execute(
            "select m.id, home_team_id, away_team_id, home_goals, away_goals from matches m"
            " join seasons s on s.id = m.season_id join competitions c on c.id = s.competition_id"
            " where c.code = 'PL' and s.label = %s and m.status = 'finished'",
            [season],
        )
    }
    by_match: dict[tuple[str, str], Rows] = {}
    for r in rows:
        by_match.setdefault((r["Match"], r["Date"]), []).append(r)
    values, skipped = [], []
    for (title, _), pair in by_match.items():
        parts = TITLE.fullmatch(title)
        home, away = (ids.get(parts[1]), ids.get(parts[4])) if parts else (None, None)
        match = ours.get((home, away))
        complete = len(pair) == 2 and {ids[r["Team"]] for r in pair} == {home, away}
        # Solo entran partidos con los dos equipos y el mismo marcador que el nuestro.
        if (
            not match
            or not complete
            or match[1] != [int(parts[2]), int(parts[3])]
            or not all(r["xG"] for r in pair)
        ):
            skipped.append(title)
            continue
        values += [
            (match[0], ids[r["Team"]], SOURCE, float(r["xG"]),
             Jsonb({k: v for k, v in r.items() if v not in ("", None)}), now)
            for r in pair
        ]  # fmt: skip
    with conn.transaction(), conn.cursor() as cursor:
        cursor.executemany(
            "insert into internal.team_match_stats"
            " (match_id, team_id, source_id, xg, stats, loaded_at)"
            " select %s, %s, id, %s, %s, %s from internal.sources where code = %s"
            " on conflict (match_id, team_id) do update set source_id = excluded.source_id,"
            " xg = excluded.xg, stats = excluded.stats, loaded_at = excluded.loaded_at",
            [(m, t, xg, stats, at, code) for m, t, code, xg, stats, at in values],
        )
    [late] = conn.execute(
        "select count(*) from matches m join seasons s on s.id = m.season_id"
        " join competitions c on c.id = s.competition_id"
        " where c.code = 'PL' and s.label = %s and m.status = 'finished' and m.kickoff_at < %s"
        " and not exists (select from internal.team_match_stats t where t.match_id = m.id)",
        [season, now - LATE],
    ).fetchone()
    return Result(len(values) // 2, skipped, late)
