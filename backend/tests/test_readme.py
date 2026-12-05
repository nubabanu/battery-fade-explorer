# SPDX-License-Identifier: MIT
# Copyright (c) 2026 Zuhal Karadavut

"""The table and the figures quoted in the README are what the backtest gives today."""

import re
from pathlib import Path

from app import backtest
from app.data import cells

README = (Path(__file__).resolve().parents[2] / "README.md").read_text(encoding="utf-8")


def averages() -> dict[tuple[int, str], float | None]:
    summaries = backtest.summarise(backtest.run(cells()))
    return {(round(100 * s.share), s.method): s.mean_absolute_error for s in summaries}


def test_readme_table_matches_the_backtest():
    rows = re.findall(r"^\| (\d+) % \| ([\d.]+) \| ([\d.]+) \|$", README, flags=re.MULTILINE)
    assert len(rows) == len(backtest.SHARES)
    found = averages()
    for share, whole, recent in rows:
        assert float(whole) == found[(int(share), "whole_history")]
        assert float(recent) == found[(int(share), "recent_trend")]


def test_readme_end_of_life_figures_match_the_data():
    lives = sorted(cell.end_of_life for cell in cells().values() if cell.end_of_life is not None)
    assert f"after {lives[0]}, {lives[1]}, {lives[2]} and {lives[3]} discharges" in README
    assert f"lasted {lives[0]} to {lives[-1]} discharges" in README


def test_readme_opening_matches_the_backtest():
    found = averages()
    assert f"{found[(50, 'recent_trend')]:g} discharges off on average" in README
    assert f"against {found[(50, 'whole_history')]:g} for" in README
