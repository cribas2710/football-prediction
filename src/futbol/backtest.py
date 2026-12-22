"""Evaluacion historica reproducible: python -m futbol.backtest [--tune]

Solo usa openfootball en su version fija, asi que no necesita claves ni base de datos."""

import argparse
from collections.abc import Callable
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass, replace
from datetime import date
from functools import partial
from itertools import product

import httpx
import numpy as np

from futbol import http, metrics, openfootball, teams
from futbol.model import Match
from futbol.models import elo, naive
from futbol.models.walk import Prediction, walk_forward

DEVELOPMENT = tuple(s for s in openfootball.SEASONS if "2013-14" <= s <= "2020-21")
VALIDATION = tuple(s for s in openfootball.SEASONS if "2021-22" <= s <= "2024-25")
RESERVED = "2025-26"  # prueba final, una sola vez: aqui ni siquiera se carga

GRID = [
    elo.Params(*values)
    for values in product((10, 15, 20, 25, 30), (40, 60, 80), (0.7, 0.85, 1), (100, 200, 300),
                          (False, True))
]  # fmt: skip


def load(read: Callable[[str], dict]) -> list[Match]:
    aliases = teams.load_aliases()
    return [
        replace(m, home=aliases[m.home], away=aliases[m.away])
        for code, season, path in openfootball.HISTORY
        if season < RESERVED
        for m in openfootball.parse(read(path), code, season)
    ]


@dataclass(frozen=True)
class Evaluation:
    p: np.ndarray
    y: np.ndarray
    blocks: np.ndarray

    @property
    def scores(self) -> dict[str, np.ndarray]:
        return {
            "Log-Loss": metrics.log_loss(self.p, self.y),
            "Brier": metrics.brier(self.p, self.y),
            "RPS": metrics.rps(self.p, self.y),
        }


def evaluate(predictions: list[Prediction], seasons: tuple[str, ...]) -> Evaluation:
    chosen = [p for p in predictions if p.match.season in seasons]
    goals = [(p.match.home_goals, p.match.away_goals) for p in chosen]
    return Evaluation(
        np.array([p.outcome for p in chosen]),
        np.array([0 if h > a else 1 if h == a else 2 for h, a in goals]),
        np.array([f"{p.match.season} {p.match.matchday}" for p in chosen]),
    )


def without_crowd(predictions: list[Prediction]) -> list[Prediction]:
    """Desde la reanudacion de junio de 2020 hasta el final de 2020-21, casi todo sin publico."""
    return [
        p for p in predictions if date(2020, 6, 17) <= p.match.kickoff_at.date() < date(2021, 7, 1)
    ]


def compare(
    new: list[Prediction], old: list[Prediction], seasons: tuple[str, ...]
) -> tuple[float, float, float]:
    """Diferencia de Log-Loss (negativa = el nuevo es mejor) y su intervalo del 95%."""
    if [p.match for p in new] != [p.match for p in old]:
        raise ValueError("Los modelos no predijeron los mismos partidos")
    a, b = evaluate(new, seasons), evaluate(old, seasons)
    diff = a.scores["Log-Loss"] - b.scores["Log-Loss"]
    return float(diff.mean()), *metrics.bootstrap_mean(diff, a.blocks)


def _development_loss(matches: list[Match], params: elo.Params) -> float:
    predictions = walk_forward(elo.Elo(params), matches)
    return float(evaluate(predictions, DEVELOPMENT).scores["Log-Loss"].mean())


def tune(matches: list[Match]) -> list[tuple[float, elo.Params]]:
    """Elige parametros solo con las temporadas de desarrollo."""
    until = [m for m in matches if m.season <= DEVELOPMENT[-1]]
    with ProcessPoolExecutor(max_workers=4) as pool:
        losses = list(pool.map(partial(_development_loss, until), GRID, chunksize=10))
    return sorted(zip(losses, GRID, strict=True), key=lambda r: r[0])


def report(matches: list[Match]) -> None:
    models = {"Ingenua": naive.Naive(), "Elo": elo.Elo()}
    predictions = {name: walk_forward(model, matches) for name, model in models.items()}
    for title, seasons in (("Desarrollo", DEVELOPMENT), ("Validacion", VALIDATION)):
        print(f"\n{title} ({seasons[0]} a {seasons[-1]})")
        for name, made in predictions.items():
            e = evaluate(made, seasons)
            values = "  ".join(f"{k} {v.mean():.4f}" for k, v in e.scores.items())
            print(f"  {name:8} {len(e.y)} partidos  {values}")
        diff, low, high = compare(predictions["Elo"], predictions["Ingenua"], seasons)
        print(f"  Elo - Ingenua, Log-Loss: {diff:+.4f} (95%: {low:+.4f} a {high:+.4f})")

    print("\nLog-Loss por temporada (ingenua, Elo)")
    for season in DEVELOPMENT + VALIDATION:
        values = [evaluate(p, (season,)).scores["Log-Loss"].mean() for p in predictions.values()]
        print(f"  {season}  " + "  ".join(f"{v:.4f}" for v in values))

    print("\nPartidos sin publico (dentro de desarrollo)")
    for name, made in predictions.items():
        e = evaluate(without_crowd(made), DEVELOPMENT)
        print(f"  {name:8} {len(e.y)} partidos  Log-Loss {e.scores['Log-Loss'].mean():.4f}"
              f"  victorias locales: previsto {e.p[:, 0].mean():.1%},"
              f" ocurrido {(e.y == 0).mean():.1%}")  # fmt: skip

    e = evaluate(predictions["Elo"], VALIDATION)
    print("\nCalibracion de Elo en validacion (tramo, casos, previsto, ocurrido)")
    for column, name in enumerate(("Local", "Empate", "Visitante")):
        for b in metrics.calibration(e.p[:, column], e.y == column):
            print(f"  {name:9} {b.low:.0%}-{b.low + 0.1:.0%}  {b.count:4}"
                  f"  {b.predicted:.1%}  {b.observed:.1%}")  # fmt: skip


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m futbol.backtest")
    parser.add_argument("--tune", action="store_true", help="repite la busqueda de parametros")
    args = parser.parse_args()
    with httpx.Client(timeout=30) as client:
        matches = load(lambda path: http.get(client, openfootball.BASE_URL + path).json())
    if args.tune:
        ranking = tune(matches)
        for loss, params in ranking[:5] + ranking[-1:]:
            print(f"{loss:.5f}  {params}")
    report(matches)


if __name__ == "__main__":
    main()
