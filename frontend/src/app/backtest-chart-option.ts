// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { BacktestSummary } from './battery-api';
import { axisLook, chartColours } from './chart-colours';
import type { ChartOption } from './echarts-setup';

/** One share of life with the result of each method at that share. */
export interface ShareRow {
  share: number;
  results: BacktestSummary[];
}

/** The API sends one entry per share and method; the table and the chart want one row per share. */
export function rowsByShare(summary: BacktestSummary[]): ShareRow[] {
  const rows: ShareRow[] = [];
  for (const result of summary) {
    const row = rows.find((candidate) => candidate.share === result.share);
    if (row) {
      row.results.push(result);
    } else {
      rows.push({ share: result.share, results: [result] });
    }
  }
  return rows;
}

export function percent(share: number): string {
  return `${Math.round(share * 100)} %`;
}

/** Builds the small chart: mean absolute error per share of life known, one line per method. */
export function backtestChartOption(rows: ShareRow[], darkScheme: boolean): ChartOption {
  const colours = chartColours(darkScheme);
  const methods = rows[0]?.results ?? [];

  return {
    animation: false,
    grid: { left: 56, right: 16, top: 48, bottom: 48 },
    legend: { top: 0, left: 0, selectedMode: false, textStyle: { color: colours.mutedText } },
    tooltip: {
      trigger: 'axis',
      backgroundColor: colours.surface,
      borderColor: colours.axisLine,
      textStyle: { color: colours.text },
    },
    xAxis: {
      ...axisLook(colours),
      type: 'category',
      name: 'Share of life known',
      nameLocation: 'middle',
      nameGap: 28,
      data: rows.map((row) => percent(row.share)),
    },
    yAxis: {
      ...axisLook(colours),
      type: 'value',
      name: 'Mean error (discharges)',
      nameLocation: 'middle',
      nameGap: 36,
      min: 0,
    },
    series: methods.map((method, index) => ({
      type: 'line',
      name: method.label,
      // A null leaves a gap in the line: no mean error when a cell had no forecast.
      data: rows.map((row) => row.results[index].mean_absolute_error),
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { color: colours.methods[index], width: 2 },
      itemStyle: { color: colours.methods[index] },
    })),
  };
}
