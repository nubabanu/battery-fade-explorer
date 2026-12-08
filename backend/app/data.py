# SPDX-License-Identifier: Apache-2.0
# Copyright (c) 2026 Zuhal Karadavut

"""Loads the capacity table and describes each cell of the study."""

from __future__ import annotations

import csv
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

CAPACITY_FILE = Path(__file__).resolve().parent.parent / "data" / "capacity.csv"

# The archive has 34 cells. These four were aged at room temperature with the same
# discharge until they wore out, so their capacity curves can be compared. The other
# cells were run at other temperatures and loads, and several have aborted runs with
# a capacity of zero.
STUDY_CELLS = ("B0005", "B0006", "B0007", "B0018")

# A cell counts as worn out when it holds 80 % of the capacity it started with.
END_OF_LIFE_SHARE = 0.8


@dataclass(frozen=True)
class Cell:
    id: str
    capacity_ah: tuple[float, ...]  # one value per discharge, in the order measured

    @property
    def threshold_ah(self) -> float:
        return round(END_OF_LIFE_SHARE * self.capacity_ah[0], 5)

    @property
    def end_of_life(self) -> int | None:
        """Number of the first discharge at or below the threshold (counted from 1)."""
        for number, capacity in enumerate(self.capacity_ah, start=1):
            if capacity <= self.threshold_ah:
                return number
        return None


def read_cells(path: Path = CAPACITY_FILE, wanted: tuple[str, ...] = STUDY_CELLS) -> dict[str, Cell]:
    capacities: dict[str, list[float]] = {cell: [] for cell in wanted}
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row["cell"] in capacities:
                capacities[row["cell"]].append(float(row["capacity_ah"]))
    return {cell: Cell(cell, tuple(values)) for cell, values in capacities.items() if values}


@lru_cache(maxsize=1)
def cells() -> dict[str, Cell]:
    return read_cells()
