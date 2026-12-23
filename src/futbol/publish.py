from collections.abc import Iterable
from datetime import datetime

import psycopg
from psycopg.types.json import Jsonb

from futbol.live import load_history
from futbol.model import Match
from futbol.models.elo import Elo
from futbol.models.poisson import Poisson
from futbol.models.walk import DAY_BEFORE, walk_forward


def _ratings(matches: Iterable[Match], now: datetime, season: str) -> dict[str, float]:
    """Elo de los equipos de Premier con todos los resultados conocidos."""
    model = Elo()
    # Pedir los pendientes hace que la temporada exista antes de su primer resultado.
    walk_forward(
        model, matches, lambda m: now if (m.season, m.status) == (season, "scheduled") else None
    )
    return {team: model.ratings[team] for team in model.divisions.get("PL", ())}


def publish(conn: psycopg.Connection, now: datetime, season: str) -> int:
    """Recalcula las probabilidades y el Elo que muestra la web para toda la temporada."""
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
    ratings = _ratings(history.values(), now, season)
    with conn.transaction(), conn.cursor() as cursor:
        cursor.execute("delete from team_ratings")
        cursor.executemany(
            "insert into team_ratings (team_id, elo, computed_at)"
            " select id, %s, %s from teams where name = %s",
            [(elo, now, team) for team, elo in ratings.items()],
        )
        cursor.execute("delete from forecasts")
        cursor.executemany(
            "insert into forecasts (match_id, kind, p_home, p_draw, p_away, p_over25, p_btts,"
            " lambda_home, lambda_away, score_matrix, computed_at)"
            " values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            rows,
        )
    return len(rows)
