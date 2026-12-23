import json
from dataclasses import asdict, replace
from datetime import UTC, datetime, time, timedelta

import psycopg
from psycopg.types.json import Jsonb

from futbol.model import Match
from futbol.models import elo, naive, poisson, poisson_xg
from futbol.models.walk import DAY_BEFORE, walk_forward
from futbol.windows import HORIZON, cutoff_for

# Si cambian los parametros o el metodo, sube la version: el historial distingue cada una.
MODELS = {
    "ingenua": {"version": "1", "params": {}, "build": naive.Naive},
    "elo": {"version": "1", "params": asdict(elo.Params()), "build": elo.Elo},
    "poisson": {"version": "1", "params": asdict(poisson.Params()), "build": poisson.Poisson},
    # En prueba: se registra para compararlo, pero la web no lo muestra.
    "poisson-xg": {
        "version": "1",
        "params": asdict(poisson_xg.XgParams()),
        "build": poisson_xg.PoissonXg,
    },
}


class VersionMismatch(RuntimeError):
    pass


def predict(conn: psycopg.Connection, now: datetime, commit: str | None) -> int:
    """Guarda las predicciones que faltan en las ventanas abiertas y devuelve cuantas."""
    upcoming = {
        match: (cutoff, kickoff)
        for match, kickoff in conn.execute(
            "select id, kickoff_at from matches where status = 'scheduled'"
            " and kickoff_precision = 'time' and kickoff_at > %s and kickoff_at <= %s",
            [now, now + HORIZON],
        )
        if (cutoff := cutoff_for(kickoff, now))
    }
    if not upcoming:
        return 0

    saved, history, trained_until = 0, None, None
    for name, spec in MODELS.items():
        version = _register(conn, name, spec)
        done = set(
            conn.execute(
                "select match_id, cutoff, kickoff_at_prediction from match_predictions"
                " where model_version_id = %s and match_id = any(%s)",
                [version, list(upcoming)],
            )
        )
        due = {m for m, (cutoff, kickoff) in upcoming.items() if (m, cutoff, kickoff) not in done}
        if not due:
            continue
        if history is None:
            history, trained_until = load_history(conn, now)
        model = spec["build"]()
        targets = {id(match): id_ for id_, match in history.items() if id_ in due}

        def when(m: Match, targets=targets, model=model) -> datetime | None:
            if id(m) in targets:
                return now
            if model.learns_from_predictions and m.status == "finished":
                return m.kickoff_at - DAY_BEFORE
            return None

        for p in walk_forward(model, history.values(), when):
            if id(p.match) in targets:
                match = targets[id(p.match)]
                _save(conn, match, version, *upcoming[match], trained_until, commit, p)
                saved += 1
    return saved


def _register(conn: psycopg.Connection, name: str, spec: dict) -> int:
    conn.execute(
        "insert into model_versions (name, version, params) values (%s, %s, %s)"
        " on conflict do nothing",
        [name, spec["version"], Jsonb(spec["params"])],
    )
    id_, params = conn.execute(
        "select id, params from model_versions where name = %s and version = %s",
        [name, spec["version"]],
    ).fetchone()
    if params != json.loads(json.dumps(spec["params"])):
        raise VersionMismatch(f"{name} cambio de parametros sin cambiar de version")
    return id_


def load_history(
    conn: psycopg.Connection, now: datetime
) -> tuple[dict[int, Match], datetime]:
    """Partidos con lo que se sabia en `now`: un resultado posterior figura como pendiente."""
    history, trained_until = {}, datetime(1970, 1, 1, tzinfo=UTC)
    for id_, *fields in conn.execute(
        "select m.id, c.code, s.label, m.matchday, h.name, a.name, m.kickoff_at,"
        " m.kickoff_precision, m.status, m.home_goals, m.away_goals, m.home_goals_ht,"
        " m.away_goals_ht, m.result_available_at, hx.xg, ax.xg from matches m"
        " join seasons s on s.id = m.season_id join competitions c on c.id = s.competition_id"
        " join teams h on h.id = m.home_team_id join teams a on a.id = m.away_team_id"
        " left join internal.team_match_stats hx on hx.match_id = m.id and hx.team_id = h.id"
        " left join internal.team_match_stats ax on ax.match_id = m.id and ax.team_id = a.id"
        " order by m.id"
    ):
        match = Match(*fields)
        if match.status == "finished":
            available = match.result_available_at
            if available <= now:
                trained_until = max(trained_until, available)
                # Al repasar la historia, un resultado cuenta desde el dia siguiente aunque lo
                # hayamos descargado mas tarde.
                day = match.kickoff_at.astimezone(UTC).date() + timedelta(days=1)
                next_day = datetime.combine(day, time(), UTC)
                match = replace(match, result_available_at=min(available, next_day))
            else:
                match = replace(
                    match, status="scheduled", home_goals=None, away_goals=None,
                    home_xg=None, away_xg=None,
                )  # fmt: skip
        history[id_] = match
    return history, trained_until


def _save(conn, match, version, cutoff, kickoff, trained_until, commit, p) -> None:
    matrix = None if p.matrix is None else Jsonb(p.matrix.round(6).tolist())
    conn.execute(
        "insert into match_predictions (match_id, model_version_id, cutoff, kickoff_at_prediction,"
        " trained_until, git_commit, p_home, p_draw, p_away, p_over25, p_btts, lambda_home,"
        " lambda_away, score_matrix)"
        " values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
        [match, version, cutoff, kickoff, trained_until, commit, *p.outcome, p.over25, p.btts,
         *(p.goals or (None, None)), matrix],
    )  # fmt: skip
