// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Zuhal Karadavut

import { CellSummary } from './battery-api';
import { defaultKnown } from './default-known';

function cell(id: string, endOfLife: number): CellSummary {
  return {
    id,
    discharges: endOfLife + 40,
    first_capacity_ah: 1.86,
    threshold_ah: 1.49,
    end_of_life: endOfLife,
    min_known: 10,
  };
}

describe('defaultKnown', () => {
  it('uses the half-even checkpoint, so B0006 is 30 and B0005 is 50', () => {
    // Math.round(0.5 * 61) is 31 and Math.round(0.5 * 101) is 51. Those are not the published fit.
    expect(Math.round(0.5 * 61)).toBe(31);
    expect(Math.round(0.5 * 101)).toBe(51);
    expect(defaultKnown(cell('B0006', 61))).toBe(30);
    expect(defaultKnown(cell('B0005', 101))).toBe(50);
  });

  it('keeps B0018 at 38 and B0007 at 62', () => {
    // 75 is a tie at 37.5. Half-even is 38, the same as half-up; truncating the tie would be 37.
    expect(defaultKnown(cell('B0018', 75))).toBe(38);
    expect(defaultKnown(cell('B0007', 124))).toBe(62);
  });
});
