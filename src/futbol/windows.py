"""Ventanas en vez de horas exactas: GitHub puede retrasar o perder una ejecucion."""

from datetime import datetime, timedelta

WINDOWS = {
    "T-24h": (timedelta(hours=22), timedelta(hours=26)),
    "T-1h": (timedelta(minutes=10), timedelta(minutes=60)),
}
HORIZON = max(high for _, high in WINDOWS.values())


def cutoff_for(kickoff: datetime, now: datetime) -> str | None:
    left = kickoff - now
    return next((name for name, (low, high) in WINDOWS.items() if low <= left <= high), None)
