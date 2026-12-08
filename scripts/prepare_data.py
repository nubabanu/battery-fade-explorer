# SPDX-License-Identifier: Apache-2.0
# Copyright (c) 2026 Zuhal Karadavut

"""Turn NASA's battery ageing archive into one small table of capacity per discharge.

Source: NASA Prognostics Center of Excellence, "Li-ion Battery Aging Datasets"
(B. Saha and K. Goebel, 2007), file "5. Battery Data Set.zip".

Usage:
    python scripts/prepare_data.py data/raw/nasa/battery_data_set.zip backend/data/capacity.csv

The archive holds six inner archives with one MATLAB file per cell. Each file lists the
cell's charge, discharge and impedance runs in the order they happened. Only the discharge
runs carry a measured capacity, so one row is written per discharge.
"""

from __future__ import annotations

import csv
import io
import sys
import zipfile
from pathlib import Path
from typing import Any

from scipy.io import loadmat


def discharge_rows(cell: str, mat_bytes: bytes) -> list[dict[str, Any]]:
    """Read one cell file and return a row for every discharge that has a capacity."""
    mat = loadmat(io.BytesIO(mat_bytes), squeeze_me=True, struct_as_record=False)
    rows: list[dict[str, Any]] = []
    number = 0
    for run in mat[cell].cycle:
        if run.type != "discharge":
            continue
        capacity = getattr(run.data, "Capacity", None)
        # A few runs were aborted by the test stand and have no capacity value.
        if capacity is None or not isinstance(capacity, int | float):
            continue
        number += 1
        rows.append(
            {
                "cell": cell,
                "discharge": number,
                "capacity_ah": round(float(capacity), 5),
                "ambient_temp_c": int(run.ambient_temperature),
            }
        )
    return rows


def read_archive(archive: Path) -> list[dict[str, Any]]:
    """Walk the outer archive and its inner archives; read each cell once."""
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    with zipfile.ZipFile(archive) as outer:
        for inner_name in sorted(outer.namelist()):
            if not inner_name.lower().endswith(".zip"):
                continue
            with zipfile.ZipFile(io.BytesIO(outer.read(inner_name))) as inner:
                for name in sorted(inner.namelist()):
                    cell = Path(name).stem
                    # Cells 25 to 28 are in two inner archives; take them once.
                    if not name.lower().endswith(".mat") or cell in seen:
                        continue
                    seen.add(cell)
                    rows.extend(discharge_rows(cell, inner.read(name)))
    return rows


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    archive, target = Path(sys.argv[1]), Path(sys.argv[2])
    rows = read_archive(archive)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["cell", "discharge", "capacity_ah", "ambient_temp_c"])
        writer.writeheader()
        writer.writerows(rows)
    cells = sorted({row["cell"] for row in rows})
    print(f"{len(rows)} discharges of {len(cells)} cells written to {target}")


if __name__ == "__main__":
    main()
