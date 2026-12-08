// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { MethodPrediction } from './battery-api';

/** Says in plain words how far a forecast is from the measured end of life. */
export function describeError(method: MethodPrediction, lastDischargeOnChart: number): string {
  if (method.predicted_end_of_life === null) {
    return 'no forecast: the line does not fall';
  }
  const beyondChart =
    method.predicted_end_of_life > lastDischargeOnChart
      ? ' (beyond the right edge of the chart)'
      : '';
  return howFarOff(method.error) + beyondChart;
}

function howFarOff(error: number | null): string {
  if (error === null) {
    return 'nothing measured to compare with';
  }
  if (error === 0) {
    return 'exactly right';
  }
  const count = Math.abs(error);
  const discharges = count === 1 ? 'discharge' : 'discharges';
  return `${count} ${discharges} ${error > 0 ? 'too late' : 'too early'}`;
}
