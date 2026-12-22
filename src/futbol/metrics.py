"""Medidas de calidad. `p` tiene una fila por partido y columnas local, empate, visitante;
`y` es la columna que ocurrio. En todas, menos es mejor."""

from dataclasses import dataclass

import numpy as np


def log_loss(p: np.ndarray, y: np.ndarray) -> np.ndarray:
    return -np.log(p[np.arange(len(y)), y])


def binary_log_loss(p: np.ndarray, happened: np.ndarray) -> np.ndarray:
    return -np.log(np.where(happened, p, 1 - p))


def brier(p: np.ndarray, y: np.ndarray) -> np.ndarray:
    return ((p - np.eye(3)[y]) ** 2).sum(axis=1)


def rps(p: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Compara probabilidades acumuladas: respeta el orden local, empate, visitante."""
    gap = np.cumsum(p, axis=1) - np.cumsum(np.eye(3)[y], axis=1)
    return (gap[:, :2] ** 2).sum(axis=1) / 2


def bootstrap_mean(
    values: np.ndarray, blocks: np.ndarray, draws: int = 5000, seed: int = 0
) -> tuple[float, float]:
    """Intervalo del 95% de la media, remuestreando bloques (jornadas) completos."""
    _, index = np.unique(blocks, return_inverse=True)
    sums, counts = np.bincount(index, weights=values), np.bincount(index)
    picks = np.random.default_rng(seed).integers(0, len(sums), (draws, len(sums)))
    means = sums[picks].sum(axis=1) / counts[picks].sum(axis=1)
    low, high = np.percentile(means, [2.5, 97.5])
    return float(low), float(high)


@dataclass(frozen=True)
class Bin:
    low: float
    count: int
    predicted: float
    observed: float


def calibration(p: np.ndarray, happened: np.ndarray) -> list[Bin]:
    """De lo que se predijo con un 60-70%, cuanto ocurrio de verdad."""
    tenth = np.minimum((p * 10).astype(int), 9)
    return [
        Bin(t / 10, int(m.sum()), float(p[m].mean()), float(happened[m].mean()))
        for t in np.unique(tenth).tolist()
        for m in [tenth == t]
    ]
