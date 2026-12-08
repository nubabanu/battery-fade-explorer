// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Zuhal Karadavut

import { CellSummary } from './battery-api';

/** Past the measured end of life there is nothing left to forecast, so the slider stops just before it. */
export function maxKnown(cell: CellSummary): number {
  return cell.end_of_life === null ? cell.discharges : cell.end_of_life - 1;
}

/**
 * Discharges already known when the page opens a cell.
 *
 * Same checkpoint as `known_at(0.5, end of life)` in the backtest: Python's half-even
 * round, and never fewer than the 30-discharge recent-trend window. `Math.round` would
 * open B0006 at 31 and B0005 at 51, off the straight-line fit behind 13.5 and 47.
 */
export function defaultKnown(cell: CellSummary): number {
  const life = cell.end_of_life ?? cell.discharges;
  return Math.min(Math.max(30, halfEvenHalf(life)), maxKnown(cell));
}

/**
 * Half of a whole number of discharges. An odd life is a tie at n + 0.5, and that tie
 * goes to the even integer, which is what Python's `round` does.
 */
function halfEvenHalf(life: number): number {
  const lower = Math.floor(life / 2);
  if (life % 2 !== 0 && lower % 2 !== 0) {
    return lower + 1;
  }
  return lower;
}
