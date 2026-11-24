"""Checks both methods against the measured end of life, at several points in a cell's life."""

from __future__ import annotations

from dataclasses import dataclass
from statistics import mean

from .data import Cell
from .fade import METHODS, MIN_KNOWN, RECENT_WINDOW, predict

# Share of the measured life that is treated as already known.
SHARES = (0.4, 0.5, 0.6, 0.7, 0.8, 0.9)


@dataclass(frozen=True)
class BacktestRow:
    cell: str
    share: float
    known: int
    measured_end_of_life: int
    method: str
    predicted_end_of_life: int | None
    error: int | None


@dataclass(frozen=True)
class BacktestSummary:
    share: float
    method: str
    label: str
    mean_absolute_error: float | None  # None when a method gave no prediction for some cell
    cells_without_prediction: int


def known_at(share: float, end_of_life: int) -> int:
    """Discharges known at this share of life; never fewer than the recent-trend window."""
    return max(round(share * end_of_life), RECENT_WINDOW, MIN_KNOWN)


def run(cells: dict[str, Cell]) -> list[BacktestRow]:
    rows: list[BacktestRow] = []
    for cell in cells.values():
        end_of_life = cell.end_of_life
        if end_of_life is None:
            continue
        for share in SHARES:
            known = known_at(share, end_of_life)
            for prediction in predict(cell.capacity_ah, known, cell.threshold_ah, end_of_life):
                rows.append(
                    BacktestRow(
                        cell.id,
                        share,
                        known,
                        end_of_life,
                        prediction.method,
                        prediction.predicted_end_of_life,
                        prediction.error,
                    )
                )
    return rows


def summarise(rows: list[BacktestRow]) -> list[BacktestSummary]:
    summaries: list[BacktestSummary] = []
    for share in SHARES:
        for method in METHODS:
            errors = [row.error for row in rows if row.share == share and row.method == method.key]
            missing = sum(error is None for error in errors)
            average = None if missing or not errors else round(mean(abs(error) for error in errors), 1)
            summaries.append(BacktestSummary(share, method.key, method.label, average, missing))
    return summaries
