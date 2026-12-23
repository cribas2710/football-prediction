from datetime import datetime

import psycopg
from psycopg.types.json import Jsonb

from futbol.live import load_history
from futbol.model import Match
from futbol.models.poisson import Poisson
from futbol.models.walk import DAY_BEFORE, walk_forward


def publish(conn: psycopg.Connection, now: datetime, season: str) -> int:
    """Recalcula las probabilidades que muestra la web para toda la temporada."""
    history, _ = load_history(conn, now)
    ids = {id(match): id_ for id_, match in history.items()}

    def when(m: Match) -> datetime | None:
        if m.season != season:
            return None
        if m.status == "finished":
            return m.kickoff_at - DAY_BEFORE
        return now if m.status == "scheduled" and m.kickoff_at > now else None

    rows = [
        (
            ids[id(p.match)], "replay" if p.match.status == "finished" else "preview",
            *p.outcome, p.over25, p.btts, *p.goals, Jsonb(p.matrix.round(6).tolist()), now,
        )
        for p in walk_forward(Poisson(), history.values(), when)
    ]  # fmt: skip
    with conn.transaction(), conn.cursor() as cursor:
        cursor.execute("delete from forecasts")
        cursor.executemany(
            "insert into forecasts (match_id, kind, p_home, p_draw, p_away, p_over25, p_btts,"
            " lambda_home, lambda_away, score_matrix, computed_at)"
            " values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            rows,
        )
    return len(rows)
