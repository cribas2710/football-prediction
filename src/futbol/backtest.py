"""Evaluacion historica reproducible: python -m futbol.backtest [--tune]

Solo usa openfootball en su version fija, asi que no necesita claves ni base de datos."""

import argparse
import os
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
from futbol.models import elo, naive, poisson
from futbol.models.walk import Prediction, walk_forward

DEVELOPMENT = tuple(s for s in openfootball.SEASONS if "2013-14" <= s <= "2020-21")
VALIDATION = tuple(s for s in openfootball.SEASONS if "2021-22" <= s <= "2024-25")
RESERVED = "2025-26"  # prueba final, una sola vez: aqui ni siquiera se carga

ELO_GRID = [
    elo.Params(*values)
    for values in product((10, 15, 20, 25, 30), (40, 60, 80), (0.7, 0.85, 1), (100, 200, 300),
                          (False, True))
]  # fmt: skip
POISSON_GRID = [
    poisson.Params(*values) for values in product((270, 365, 540), (1, 2, 3, 5), (0.2, 0.4, 0.6))
]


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


def _development_loss(matches: list[Match], params: elo.Params | poisson.Params) -> float:
    model = elo.Elo(params) if isinstance(params, elo.Params) else poisson.Poisson(params)
    predictions = walk_forward(model, matches)
    return float(evaluate(predictions, DEVELOPMENT).scores["Log-Loss"].mean())


def tune(matches: list[Match], grid: list) -> list[tuple[float, object]]:
    """Elige parametros solo con las temporadas de desarrollo."""
    until = [m for m in matches if m.season <= DEVELOPMENT[-1]]
    with ProcessPoolExecutor(max_workers=max(1, (os.cpu_count() or 2) - 2)) as pool:
        losses = list(pool.map(partial(_development_loss, until), grid))
    return sorted(zip(losses, grid, strict=True), key=lambda r: r[0])


def goal_market(
    predictions: list[Prediction], seasons: tuple[str, ...], market: str
) -> tuple[np.ndarray, np.ndarray]:
    """Probabilidad dada y si ocurrio, para 'over25' o 'btts'."""
    chosen = [p for p in predictions if p.match.season in seasons]
    goals = np.array([(p.match.home_goals, p.match.away_goals) for p in chosen])
    happened = goals.sum(axis=1) > 2 if market == "over25" else goals.min(axis=1) > 0
    return np.array([getattr(p, market) for p in chosen]), happened


def _difference(name: str, diff: np.ndarray, blocks: np.ndarray) -> None:
    low, high = metrics.bootstrap_mean(diff, blocks)
    print(f"  {name}: {diff.mean():+.4f} (95%: {low:+.4f} a {high:+.4f})")


def report(matches: list[Match]) -> None:
    models = {"Ingenua": naive.Naive(), "Elo": elo.Elo(), "Poisson": poisson.Poisson()}
    predictions = {name: walk_forward(model, matches) for name, model in models.items()}
    for title, seasons in (("Desarrollo", DEVELOPMENT), ("Validacion", VALIDATION)):
        print(f"\n{title} ({seasons[0]} a {seasons[-1]}): 1X2")
        for name, made in predictions.items():
            e = evaluate(made, seasons)
            values = "  ".join(f"{k} {v.mean():.4f}" for k, v in e.scores.items())
            print(f"  {name:8} {len(e.y)} partidos  {values}")
        for new, old in (("Elo", "Ingenua"), ("Poisson", "Ingenua"), ("Poisson", "Elo")):
            diff, low, high = compare(predictions[new], predictions[old], seasons)
            print(f"  {new} - {old}, Log-Loss: {diff:+.4f} (95%: {low:+.4f} a {high:+.4f})")
        blocks = evaluate(predictions["Ingenua"], seasons).blocks
        for market, label in (("over25", "Over 2.5"), ("btts", "BTTS")):
            losses = {}
            for name in ("Ingenua", "Poisson"):
                p, happened = goal_market(predictions[name], seasons, market)
                losses[name] = metrics.binary_log_loss(p, happened)
                print(f"  {label:8} {name:8} Log-Loss {losses[name].mean():.4f}"
                      f"  previsto {p.mean():.1%}  ocurrido {happened.mean():.1%}")  # fmt: skip
            _difference(f"{label} Poisson - Ingenua", losses["Poisson"] - losses["Ingenua"], blocks)

    print(f"\nLog-Loss de 1X2 por temporada ({', '.join(models)})")
    for season in DEVELOPMENT + VALIDATION:
        values = [evaluate(p, (season,)).scores["Log-Loss"].mean() for p in predictions.values()]
        print(f"  {season}  " + "  ".join(f"{v:.4f}" for v in values))

    print("\nPartidos sin publico (dentro de desarrollo)")
    for name, made in predictions.items():
        e = evaluate(without_crowd(made), DEVELOPMENT)
        print(f"  {name:8} {len(e.y)} partidos  Log-Loss {e.scores['Log-Loss'].mean():.4f}"
              f"  victorias locales: previsto {e.p[:, 0].mean():.1%},"
              f" ocurrido {(e.y == 0).mean():.1%}")  # fmt: skip

    print("\nCalibracion en validacion (tramo, casos, previsto, ocurrido)")
    for name in ("Elo", "Poisson"):
        e = evaluate(predictions[name], VALIDATION)
        for column, result in enumerate(("Local", "Empate", "Visitante")):
            _print_bins(f"{name} {result}", e.p[:, column], e.y == column)
    for market, label in (("over25", "Over 2.5"), ("btts", "BTTS")):
        _print_bins(f"Poisson {label}", *goal_market(predictions["Poisson"], VALIDATION, market))


def _print_bins(name: str, p: np.ndarray, happened: np.ndarray) -> None:
    for b in metrics.calibration(p, happened):
        print(f"  {name:17} {b.low:.0%}-{b.low + 0.1:.0%}  {b.count:4}"
              f"  {b.predicted:.1%}  {b.observed:.1%}")  # fmt: skip


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m futbol.backtest")
    parser.add_argument("--tune", action="store_true", help="repite la busqueda de parametros")
    args = parser.parse_args()
    with httpx.Client(timeout=30) as client:
        matches = load(lambda path: http.get(client, openfootball.BASE_URL + path).json())
    if args.tune:
        for grid in (ELO_GRID, POISSON_GRID):
            ranking = tune(matches, grid)
            for loss, params in ranking[:5] + ranking[-1:]:
                print(f"{loss:.5f}  {params}")
    report(matches)


if __name__ == "__main__":
    main()
