import csv
from collections.abc import Iterable

import psycopg

from futbol.db import ROOT

ALIASES = ROOT / "data" / "team_aliases.csv"


class UnknownTeams(ValueError):
    pass


def load_aliases() -> dict[str, str]:
    with ALIASES.open(encoding="utf-8", newline="") as file:
        return {row["name"]: row["team"] for row in csv.DictReader(file)}


def sync_aliases(conn: psycopg.Connection) -> None:
    """Copia a la base el archivo revisado a mano, que es la unica autoridad."""
    aliases = load_aliases()
    names, clubs = list(aliases), list(aliases.values())
    with conn.transaction():
        conn.execute(
            "insert into teams (name, country) select distinct unnest(%s::text[]), 'England'"
            " on conflict (name) do nothing",
            [clubs],
        )
        conn.execute(
            "insert into internal.team_aliases (external_name, team_id)"
            " select a.name, t.id from unnest(%s::text[], %s::text[]) a (name, team)"
            " join teams t on t.name = a.team"
            " on conflict (external_name) do update set team_id = excluded.team_id"
            " where team_aliases.team_id <> excluded.team_id",
            [names, clubs],
        )
        conn.execute(
            "update internal.alias_review_queue set status = 'resolved'"
            " where status = 'pending' and external_name = any(%s)",
            [names],
        )


def known(conn: psycopg.Connection, source: str, names: Iterable[str]) -> dict[str, int]:
    """Ids de los nombres conocidos. Los demas pasan a revision manual, nunca se adivinan."""
    names = set(names)
    ids = dict(
        conn.execute(
            "select external_name, team_id from internal.team_aliases"
            " where external_name = any(%s)",
            [list(names)],
        ).fetchall()
    )
    if missing := sorted(names - ids.keys()):
        conn.execute(
            "insert into internal.alias_review_queue (source_id, external_name)"
            " select s.id, unnest(%s::text[]) from internal.sources s where s.code = %s"
            " on conflict do nothing",
            [missing, source],
        )
    return ids


def resolve(conn: psycopg.Connection, source: str, names: Iterable[str]) -> dict[str, int]:
    names = set(names)
    ids = known(conn, source, names)
    if missing := sorted(names - ids.keys()):
        raise UnknownTeams(f"Equipos sin equivalencia en {ALIASES.name}: {', '.join(missing)}")
    return ids


def pending(conn: psycopg.Connection) -> list[tuple[str, str]]:
    return conn.execute(
        "select s.code, q.external_name from internal.alias_review_queue q"
        " join internal.sources s on s.id = q.source_id where q.status = 'pending' order by 1, 2"
    ).fetchall()
