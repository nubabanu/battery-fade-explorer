// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { MethodPrediction } from './battery-api';
import { describeError } from './describe-error';

const lastDischargeOnChart = 269;

function forecast(predicted_end_of_life: number | null, error: number | null): MethodPrediction {
  return {
    method: 'whole_history',
    label: 'Whole history',
    intercept: 1.9,
    slope: -0.004,
    predicted_end_of_life,
    error,
  };
}

describe('describeError', () => {
  it('says how many discharges a forecast is too late', () => {
    expect(describeError(forecast(113, 12), lastDischargeOnChart)).toBe('12 discharges too late');
  });

  it('says how many discharges a forecast is too early', () => {
    expect(describeError(forecast(96, -5), lastDischargeOnChart)).toBe('5 discharges too early');
  });

  it('uses the singular for one discharge', () => {
    expect(describeError(forecast(102, 1), lastDischargeOnChart)).toBe('1 discharge too late');
    expect(describeError(forecast(100, -1), lastDischargeOnChart)).toBe('1 discharge too early');
  });

  it('says when a forecast is exactly right', () => {
    expect(describeError(forecast(101, 0), lastDischargeOnChart)).toBe('exactly right');
  });

  it('explains a missing forecast', () => {
    expect(describeError(forecast(null, null), lastDischargeOnChart)).toBe(
      'no forecast: the line does not fall',
    );
  });

  it('adds a note when the forecast lies beyond the chart', () => {
    expect(describeError(forecast(390, 289), lastDischargeOnChart)).toBe(
      '289 discharges too late (beyond the right edge of the chart)',
    );
  });

  it('adds no note for a forecast on the last discharge of the chart', () => {
    expect(describeError(forecast(269, 168), lastDischargeOnChart)).toBe('168 discharges too late');
  });

  it('says when there is no measured end of life to compare with', () => {
    expect(describeError(forecast(150, null), lastDischargeOnChart)).toBe(
      'nothing measured to compare with',
    );
  });
});
