# SPDX-License-Identifier: Apache-2.0
# Copyright (c) 2026 Zuhal Karadavut

"""Forecasts of when a cell will reach its end-of-life threshold.

Two of them draw a straight line through capacity measurements that are already known
and follow it down to the threshold. They differ in which measurements they trust:

* whole history: an ordinary least-squares line through every known discharge.
* recent trend: a line through the last 30 known discharges whose slope is the median
  of the slopes between all pairs of points (Theil-Sen). The median ignores the
  jumps a cell shows when it recovers some capacity after a rest.

A quadratic least-squares fit through those same known discharges is a third check.
It stays out of the two forecasts above: the page draws straight lines, and a
quadratic that turns upward can miss the threshold entirely.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from statistics import median

import numpy as np

RECENT_WINDOW = 30
MIN_KNOWN = 10
FLAT_SLOPE = 1e-9  # Ah per discharge; a cell losing less than this is not ageing
# Ah per discharge squared. Below this the quadratic formula is unstable and the
# curve is already the least-squares line, so the straight-line crossing is used.
FLAT_CURVATURE = 1e-12


@dataclass(frozen=True)
class Line:
    """capacity = intercept + slope * discharge number"""

    intercept: float
    slope: float

    def at(self, discharge: float) -> float:
        return self.intercept + self.slope * discharge


def whole_history(capacity: Sequence[float]) -> Line:
    numbers = np.arange(1, len(capacity) + 1)
    slope, intercept = np.polyfit(numbers, np.asarray(capacity, dtype=float), 1)
    return Line(float(intercept), float(slope))


def recent_trend(capacity: Sequence[float], window: int = RECENT_WINDOW) -> Line:
    start = max(len(capacity) - window, 0)
    points = [(number, value) for number, value in enumerate(capacity, start=1)][start:]
    slopes = [
        (later_value - earlier_value) / (later - earlier)
        for index, (earlier, earlier_value) in enumerate(points)
        for later, later_value in points[index + 1 :]
    ]
    slope = median(slopes)
    intercept = median(value - slope * number for number, value in points)
    return Line(float(intercept), float(slope))


def crossing(line: Line, threshold: float, after: int) -> int | None:
    """First discharge later than `after` at which the line is at or below the threshold.

    Returns None when the line does not fall, because then it never gets there.
    A fit to a perfectly flat cell can come out a hair below zero through rounding,
    so slopes that close to zero count as flat.
    """
    if line.slope > -FLAT_SLOPE:
        return None
    exact = (threshold - line.intercept) / line.slope
    return max(math.ceil(exact), after + 1)


@dataclass(frozen=True)
class Quadratic:
    """capacity = intercept + slope * discharge + curvature * discharge^2"""

    intercept: float
    slope: float
    curvature: float

    def at(self, discharge: float) -> float:
        return self.intercept + self.slope * discharge + self.curvature * discharge * discharge


def quadratic_history(capacity: Sequence[float]) -> Quadratic:
    """Least-squares quadratic through every discharge, numbered from 1 as in `whole_history`."""
    numbers = np.arange(1, len(capacity) + 1, dtype=float)
    curvature, slope, intercept = np.polyfit(numbers, np.asarray(capacity, dtype=float), 2)
    return Quadratic(float(intercept), float(slope), float(curvature))


def quadratic_crossing(curve: Quadratic, threshold: float, after: int) -> int | None:
    """First discharge later than `after` at which the quadratic is at or below the threshold.

    Returns None when the curve never gets there. A positive curvature can bottom
    out above the threshold, and then the cell has no end of life on this fit.
    """
    if abs(curve.curvature) <= FLAT_CURVATURE:
        return crossing(Line(curve.intercept, curve.slope), threshold, after)

    discriminant = curve.slope * curve.slope - 4 * curve.curvature * (curve.intercept - threshold)
    if discriminant < 0:
        return after + 1 if curve.curvature < 0 else None

    sqrt_discriminant = math.sqrt(discriminant)
    twice_curvature = 2 * curve.curvature
    high = max(
        (-curve.slope - sqrt_discriminant) / twice_curvature,
        (-curve.slope + sqrt_discriminant) / twice_curvature,
    )
    # Past the later root an upward curve is back above the threshold and stays
    # there; a downward curve may still sit just above it through rounding at high.
    last = max(math.ceil(high), after + 1)
    for discharge in range(after + 1, last + 1):
        if curve.at(discharge) <= threshold:
            return discharge
    if curve.curvature < 0:
        discharge = last + 1
        while curve.at(discharge) > threshold:
            discharge += 1
        return discharge
    return None


@dataclass(frozen=True)
class Method:
    key: str
    label: str
    fit: Callable[[Sequence[float]], Line]


METHODS = (
    Method("whole_history", "Whole history", whole_history),
    Method("recent_trend", f"Recent trend (last {RECENT_WINDOW})", recent_trend),
)


@dataclass(frozen=True)
class Prediction:
    method: str
    label: str
    line: Line
    predicted_end_of_life: int | None
    error: int | None  # predicted minus measured; positive means "too late"


def predict(
    capacity: Sequence[float], known: int, threshold: float, measured_end_of_life: int | None
) -> list[Prediction]:
    """Fit each method to the first `known` discharges and compare with what was measured."""
    if not MIN_KNOWN <= known <= len(capacity):
        raise ValueError(f"known must be between {MIN_KNOWN} and {len(capacity)}")
    seen = capacity[:known]
    predictions = []
    for method in METHODS:
        line = method.fit(seen)
        predicted = crossing(line, threshold, after=known)
        error = None if predicted is None or measured_end_of_life is None else predicted - measured_end_of_life
        predictions.append(Prediction(method.key, method.label, line, predicted, error))
    return predictions
