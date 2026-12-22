from collections.abc import Iterable
from dataclasses import dataclass

import psycopg

from futbol import teams
from futbol.model import Match

SCORE = ("home_goals", "away_goals", "home_goals_ht", "away_goals_ht")
CALENDAR = ("matchday", "kickoff_at", "kickoff_precision", "status")


@dataclass(frozen=True)
class SaveResult:
    inserted: int
    updated: int
    conflicts: int


def save_matches(conn: psycopg.Connection, matches: Iterable[Match], source: str) -> SaveResult:
    """Inserta o actualiza en bloque; repetir la carga no cambia nada.

    - Un partido terminado solo lo corrige la fuente que dio su marcador.
    - Si otra fuente da un marcador distinto, se anota la contradiccion y no se toca el dato.
    """
    matches = list(matches)
    # Fuera de la transaccion: los nombres dudosos quedan en revision aunque la carga falle.
    ids = teams.resolve(conn, source, {n for m in matches for n in (m.home, m.away)})
    with conn.transaction():
        [source_id] = conn.execute(
            "select id from internal.sources where code = %s", [source]
        ).fetchone()
        _stage(conn, matches, ids)
        inserted = conn.execute(
            "insert into matches (season_id, home_team_id, away_team_id, matchday, kickoff_at,"
            " kickoff_precision, status, home_goals, away_goals, home_goals_ht, away_goals_ht,"
            " result_available_at) select * from incoming on conflict do nothing"
        ).rowcount
        conn.execute(
            """
            create temp table pair on commit drop as
            select m.id, m.status = 'finished' as done, i.status = 'finished' as brings_result,
                   coalesce(r.source_id = %(source)s, false) as same_source, i.*
            from incoming i
            join matches m using (season_id, home_team_id, away_team_id)
            left join internal.match_result_sources r on r.match_id = m.id
            """,
            {"source": source_id},
        )
        conflicts = _log_changes(
            conn, source_id, ("home_goals", "away_goals"),
            "p.done and p.brings_result and not p.same_source", applied=False,
        )  # fmt: skip
        # Un resultado no se borra, y uno ajeno no se corrige.
        editable = "(not p.done or (p.same_source and p.brings_result))"
        _log_changes(conn, source_id, CALENDAR + SCORE, editable, applied=True)
        columns = CALENDAR + SCORE
        updated = conn.execute(
            f"""
            update matches m set {", ".join(f"{c} = p.{c}" for c in columns)},
                   result_available_at = coalesce(m.result_available_at, p.result_available_at)
            from pair p where p.id = m.id and {editable}
              and ({", ".join(f"m.{c}" for c in columns)})
                  is distinct from ({", ".join(f"p.{c}" for c in columns)})
            """
        ).rowcount
        conn.execute(
            "insert into internal.match_result_sources (match_id, source_id)"
            " select id, %s from pair where brings_result on conflict do nothing",
            [source_id],
        )
        conn.execute("drop table pair, incoming")
    return SaveResult(inserted, updated, conflicts)


def _stage(conn: psycopg.Connection, matches: list[Match], ids: dict[str, int]) -> None:
    seasons = {(m.competition, m.season) for m in matches}
    for competition, label in seasons:
        conn.execute(
            "insert into seasons (competition_id, label) select id, %s from competitions"
            " where code = %s on conflict do nothing",
            [label, competition],
        )
    season_ids = {
        (code, label): id_
        for code, label, id_ in conn.execute(
            "select c.code, s.label, s.id from seasons s join competitions c"
            " on c.id = s.competition_id"
        )
    }
    conn.execute(
        """
        create temp table incoming (
          season_id bigint, home_team_id bigint, away_team_id bigint, matchday int,
          kickoff_at timestamptz, kickoff_precision text, status text, home_goals int,
          away_goals int, home_goals_ht int, away_goals_ht int, result_available_at timestamptz,
          primary key (season_id, home_team_id, away_team_id)
        ) on commit drop
        """
    )
    with conn.cursor().copy("copy incoming from stdin") as copy:
        for m in matches:
            copy.write_row(
                (
                    season_ids[m.competition, m.season], ids[m.home], ids[m.away], m.matchday,
                    m.kickoff_at, m.kickoff_precision, m.status, m.home_goals, m.away_goals,
                    m.home_goals_ht, m.away_goals_ht, m.result_available_at,
                )
            )  # fmt: skip
    conn.execute(
        "update seasons s set starts_on = x.first, ends_on = x.last from ("
        " select season_id, min(kickoff_at)::date as first, max(kickoff_at)::date as last"
        " from incoming group by 1) x where s.id = x.season_id"
        " and (s.starts_on, s.ends_on) is distinct from (x.first, x.last)"
    )


def _log_changes(
    conn: psycopg.Connection, source_id: int, fields: tuple, where: str, applied: bool
) -> int:
    """Anota cambios de datos que ya existian. Un marcador nuevo no es un cambio."""
    total = 0
    for field in fields:
        total += conn.execute(
            f"""
            insert into internal.match_changes
              (match_id, field, old_value, new_value, source_id, applied)
            select m.id, %(field)s, m.{field}::text, p.{field}::text, %(source)s, %(applied)s
            from pair p join matches m on m.id = p.id
            where {where} and m.{field} is not null and p.{field} is distinct from m.{field}
              and not (%(field)s = 'status' and p.brings_result)
              and (%(applied)s or not exists (
                select from internal.match_changes c
                where c.match_id = m.id and c.field = %(field)s and not c.applied
                  and c.source_id = %(source)s and c.new_value = p.{field}::text))
            """,
            {"field": field, "source": source_id, "applied": applied},
        ).rowcount
    return total


def compare_scores(
    conn: psycopg.Connection, matches: Iterable[Match], source: str
) -> tuple[int, list[str]]:
    """Contrasta marcadores de otra fuente con los guardados, sin modificar nada."""
    finished = [m for m in matches if m.status == "finished"]
    ids = teams.resolve(conn, source, {n for m in finished for n in (m.home, m.away)})
    saved = {
        (code, label, home, away): goals
        for code, label, home, away, *goals in conn.execute(
            "select c.code, s.label, m.home_team_id, m.away_team_id, m.home_goals, m.away_goals"
            " from matches m join seasons s on s.id = m.season_id"
            " join competitions c on c.id = s.competition_id where m.status = 'finished'"
        )
    }
    checked, differences = 0, []
    for m in finished:
        goals = saved.get((m.competition, m.season, ids[m.home], ids[m.away]))
        if goals is None:
            differences.append(f"{m.home} - {m.away}: no esta guardado")
            continue
        checked += 1
        if goals != [m.home_goals, m.away_goals]:
            differences.append(
                f"{m.home} - {m.away}: guardado {goals[0]}-{goals[1]},"
                f" otra fuente {m.home_goals}-{m.away_goals}"
            )
    return checked, differences
