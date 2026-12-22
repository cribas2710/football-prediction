import hashlib
from datetime import UTC, datetime, timedelta

import httpx
import psycopg
from psycopg.types.json import Jsonb

from futbol import http, teams

SOURCE = "the-odds-api"
URL = "https://api.the-odds-api.com/v4/sports/soccer_epl"
REGION = "uk"
MONTHLY_LIMIT = 450  # de 500 gratuitos: margen para no quedarnos sin servicio

WINDOWS = {
    "T-24h": (timedelta(hours=22), timedelta(hours=26)),
    "T-1h": (timedelta(minutes=10), timedelta(minutes=60)),
}


class BudgetExceeded(RuntimeError):
    pass


def cutoff_for(kickoff: datetime, now: datetime) -> str | None:
    left = kickoff - now
    return next((name for name, (low, high) in WINDOWS.items() if low <= left <= high), None)


def capture(
    conn: psycopg.Connection, client: httpx.Client, key: str, now: datetime, manual: bool = False
) -> int:
    """Guarda las cuotas de los partidos en ventana y devuelve cuantos precios guardo."""
    matches = _matches(conn, now, manual)
    done = set(
        conn.execute(
            "select match_id, cutoff, market_set from internal.odds_captures"
            " where match_id = any(%s)",
            [[m for m, _ in matches.values()]],
        ).fetchall()
    )
    pending = {
        pair: (match, cutoff)
        for pair, (match, cutoff) in matches.items()
        if not {(match, cutoff, "featured"), (match, cutoff, "btts")} <= done
    }
    if not pending:
        return 0

    events = _get(conn, client, key, "/odds", "h2h,totals", now)
    ids = teams.known(conn, SOURCE, {n for e in events for n in (e["home_team"], e["away_team"])})
    total, found = 0, set()
    for event in events:
        pair = (ids.get(event["home_team"]), ids.get(event["away_team"]))
        if pair not in pending:
            continue
        found.add(pair)
        match, cutoff = pending[pair]
        started = datetime.fromisoformat(event["commence_time"]) <= now
        if (match, cutoff, "featured") not in done:
            total += _save(conn, match, cutoff, "featured", [] if started else _prices(event), now)
        if (match, cutoff, "btts") not in done:
            btts = {}
            if not started:
                try:
                    btts = _get(conn, client, key, f"/events/{event['id']}/odds", "btts", now)
                except http.ApiError as error:
                    # Se anota sin precios: repetirlo volveria a pagar la consulta general.
                    print(f"BTTS no disponible: {str(error).rsplit(': ', 1)[-1]}")
            total += _save(conn, match, cutoff, "btts", _prices(btts), now)
    # Sin cuotas publicadas: se anota para no pagar la misma consulta cada 15 minutos.
    for pair in pending.keys() - found:
        for market_set in ("featured", "btts"):
            _save(conn, *pending[pair], market_set, [], now)
    return total


def _matches(conn: psycopg.Connection, now: datetime, manual: bool) -> dict:
    """{(local, visitante): (partido, ventana)} de los partidos que toca consultar."""
    horizon = timedelta(days=8) if manual else WINDOWS["T-24h"][1]
    rows = conn.execute(
        "select id, home_team_id, away_team_id, kickoff_at from matches"
        " where status = 'scheduled' and kickoff_precision = 'time'"
        " and kickoff_at > %s and kickoff_at <= %s order by kickoff_at",
        [now, now + horizon],
    ).fetchall()
    if manual:  # solo la proxima jornada: BTTS cuesta un credito por partido
        rows = rows[:10]
    result = {}
    for match, home, away, kickoff in rows:
        if cutoff := "manual" if manual else cutoff_for(kickoff, now):
            result[home, away] = (match, cutoff)
    return result


def _get(conn, client, key: str, path: str, markets: str, now: datetime):
    [spent] = conn.execute(
        "select coalesce(sum(u.credits), 0) from internal.api_usage u"
        " join internal.sources s on s.id = u.source_id"
        " where s.code = %s and u.day >= date_trunc('month', %s::timestamptz at time zone 'utc')",
        [SOURCE, now],
    ).fetchone()
    if spent >= MONTHLY_LIMIT:
        raise BudgetExceeded(f"{spent} creditos usados este mes; el tope propio es {MONTHLY_LIMIT}")
    params = {"regions": REGION, "markets": markets, "oddsFormat": "decimal"}
    response = http.get(client, URL + path, params | {"apiKey": key})
    conn.execute(
        "insert into internal.api_usage (source_id, day, requests, credits)"
        " select id, %s, 1, %s from internal.sources where code = %s"
        " on conflict (source_id, day) do update"
        " set requests = api_usage.requests + 1, credits = api_usage.credits + excluded.credits",
        [now.astimezone(UTC).date(), int(response.headers.get("x-requests-last", 0)), SOURCE],
    )
    conn.execute(
        "insert into internal.raw_payloads"
        " (source_id, endpoint, params, payload, sha256, fetched_at)"
        " select id, %s, %s, %s, %s, %s from internal.sources where code = %s"
        " on conflict do nothing",
        [path, Jsonb(params), Jsonb(response.json()),
         hashlib.sha256(response.content).hexdigest(), now, SOURCE],
    )  # fmt: skip
    return response.json()


def _prices(event: dict) -> list[tuple]:
    names = {"Draw": "draw", "Over": "over", "Under": "under", "Yes": "yes", "No": "no",
             event.get("home_team"): "home", event.get("away_team"): "away"}  # fmt: skip
    return [
        (book["key"], market["key"], o.get("point"), names[o["name"]], o["price"])
        for book in event.get("bookmakers", [])
        for market in book["markets"]
        if market["key"] in ("h2h", "totals", "btts")
        for o in market["outcomes"]
        if o["price"] > 1
    ]


def _save(
    conn, match: int, cutoff: str, market_set: str, prices: list[tuple], now: datetime
) -> int:
    with conn.transaction(), conn.cursor() as cursor:
        cursor.executemany(
            "insert into internal.odds_snapshots"
            " (match_id, bookmaker, market, line, outcome, price, captured_at, source_id)"
            " select %s, %s, %s, %s, %s, %s, %s, id from internal.sources where code = %s"
            " on conflict do nothing",
            [(match, *price, now, SOURCE) for price in prices],
        )
        cursor.execute(
            "insert into internal.odds_captures values (%s, %s, %s, %s, %s) on conflict do nothing",
            [match, cutoff, market_set, now, len(prices)],
        )
    return len(prices)
