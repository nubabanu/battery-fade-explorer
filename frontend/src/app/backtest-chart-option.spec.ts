// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { backtestChartOption, percent, rowsByShare } from './backtest-chart-option';
import { BacktestSummary } from './battery-api';

function result(
  share: number,
  method: string,
  mean_absolute_error: number | null,
): BacktestSummary {
  return {
    share,
    method,
    label: method === 'whole_history' ? 'Whole history' : 'Recent trend (last 30)',
    mean_absolute_error,
    cells_without_prediction: mean_absolute_error === null ? 1 : 0,
  };
}

const summary = [
  result(0.4, 'whole_history', 86),
  result(0.4, 'recent_trend', 65.5),
  result(0.5, 'whole_history', 47),
  result(0.5, 'recent_trend', null),
];

describe('rowsByShare', () => {
  it('puts the results of all methods for one share into one row', () => {
    const rows = rowsByShare(summary);

    expect(rows.map((row) => row.share)).toEqual([0.4, 0.5]);
    expect(rows[0].results.map((one) => one.mean_absolute_error)).toEqual([86, 65.5]);
    expect(rows[1].results.map((one) => one.mean_absolute_error)).toEqual([47, null]);
  });
});

describe('percent', () => {
  it('writes a share as a whole percentage', () => {
    expect(percent(0.4)).toBe('40 %');
    // 0.7 * 100 is 70.00000000000001 in floating point.
    expect(percent(0.7)).toBe('70 %');
  });
});

describe('backtestChartOption', () => {
  it('draws one line per method over the shares, with a gap where there is no mean error', () => {
    const option = backtestChartOption(rowsByShare(summary), false);
    const series = option.series as unknown as { name: string; data: (number | null)[] }[];

    expect((option.xAxis as { data: string[] }).data).toEqual(['40 %', '50 %']);
    expect(series.map((one) => one.name)).toEqual(['Whole history', 'Recent trend (last 30)']);
    expect(series[0].data).toEqual([86, 47]);
    expect(series[1].data).toEqual([65.5, null]);
  });
});
