from dataclasses import dataclass
from datetime import datetime, timedelta

import psycopg

from futbol import teams

EXPECTED = {"PL": (380, 38), "ELC": (552, 46)}  # partidos en total y por equipo

# Temporadas ya acabadas (desde el 1 de julio del segundo ano).
SEASONS = """
    select c.code, s.label, count(*), count(*) filter (where m.status = 'finished'),
           count(*) filter (where m.home_goals = 0 and m.away_goals = 0),
           (select count(*) from (
              select from matches x
              cross join lateral (values (x.home_team_id), (x.away_team_id)) t (id)
              where x.season_id = s.id group by t.id having count(*) <> %(per_team)s) uneven)
    from matches m join seasons s on s.id = m.season_id
    join competitions c on c.id = s.competition_id
    where c.code = %(code)s and make_date(left(s.label, 4)::int + 1, 7, 1) <= %(now)s
    group by c.code, s.id, s.label order by s.label
"""


@dataclass(frozen=True)
class Check:
    name: str
    passed: bool
    detail: str


def check(conn: psycopg.Connection, now: datetime) -> list[Check]:
    checks = []
    seasons = [
        row
        for code, (_, per_team) in EXPECTED.items()
        for row in conn.execute(SEASONS, {"code": code, "per_team": per_team, "now": now})
    ]
    for code, label, total, finished, goalless, uneven in seasons:
        season = f"{code} {label}"
        expected = EXPECTED[code][0]
        checks += [
            Check(f"partidos {season}", total == finished == expected,
                  f"{finished} terminados de {total}; se esperan {expected}"),
            Check(f"partidos por equipo {season}", uneven == 0,
                  f"{uneven} equipos con un total distinto de {EXPECTED[code][1]}"),
            Check(f"empates 0-0 {season}", goalless > 0, f"{goalless} empates 0-0"),
        ]  # fmt: skip
    [overdue] = conn.execute(
        "select count(*) from matches where status in ('scheduled', 'live') and kickoff_at < %s",
        [now - timedelta(days=2)],
    ).fetchone()
    checks.append(Check("resultados al dia", overdue == 0, f"{overdue} partidos sin resultado"))
    [conflicts] = conn.execute(
        "select count(distinct match_id) from internal.match_changes where not applied"
    ).fetchone()
    checks.append(
        Check("fuentes de acuerdo", conflicts == 0, f"{conflicts} partidos en contradiccion")
    )
    unknown = teams.pending(conn)
    checks.append(
        Check("equipos identificados", not unknown,
              "; ".join(f"{name} ({source})" for source, name in unknown) or "ninguno pendiente")
    )  # fmt: skip
    return checks


def save(conn: psycopg.Connection, run_id: int, checks: list[Check]) -> None:
    with conn.cursor() as cursor:
        cursor.executemany(
            "insert into internal.quality_checks (run_id, name, passed, detail)"
            " values (%s, %s, %s, %s)",
            [(run_id, c.name, c.passed, c.detail) for c in checks],
        )
