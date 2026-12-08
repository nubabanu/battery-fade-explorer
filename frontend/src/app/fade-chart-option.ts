// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import type { LineSeriesOption, ScatterSeriesOption } from 'echarts/charts';
import type { MarkLineComponentOption } from 'echarts/components';

import { CellDetail, CellSummary, Measurement, MethodPrediction, Prediction } from './battery-api';
import { ChartColours, axisLook, chartColours } from './chart-colours';
import type { ChartOption } from './echarts-setup';

/**
 * The x-axis never runs further than this. Without the cap, a forecast far in the
 * future would squeeze all measurements into the left edge of the chart.
 */
export function lastDischargeOnChart(discharges: number): number {
  return Math.round(1.6 * discharges);
}

/** Builds the main chart: measured capacity, the threshold and one straight line per forecast. */
export function fadeChartOption(
  cell: CellDetail,
  prediction: Prediction | null,
  known: number,
  darkScheme: boolean,
): ChartOption {
  const colours = chartColours(darkScheme);
  const methods = prediction?.methods ?? [];
  const capacities = cell.capacity.map((measurement) => measurement.capacity_ah);
  const knownOnes = cell.capacity.filter((measurement) => measurement.discharge <= known);
  const laterOnes = cell.capacity.filter((measurement) => measurement.discharge > known);

  return {
    // The whole chart is redrawn on every slider step; an entry animation would restart each time.
    animation: false,
    grid: { left: 56, right: 16, top: 72, bottom: 48 },
    legend: { top: 0, left: 0, selectedMode: false, textStyle: { color: colours.mutedText } },
    tooltip: {
      trigger: 'item',
      backgroundColor: colours.surface,
      borderColor: colours.axisLine,
      textStyle: { color: colours.text },
    },
    xAxis: {
      ...axisLook(colours),
      type: 'value',
      name: 'Discharge',
      nameLocation: 'middle',
      nameGap: 28,
      min: 0,
      max: Math.max(cell.discharges, ...methods.map((method) => lineEnd(method, cell))),
      splitLine: { show: false },
    },
    yAxis: {
      ...axisLook(colours),
      type: 'value',
      name: 'Capacity (Ah)',
      nameLocation: 'middle',
      nameGap: 40,
      interval: 0.1,
      // The axis follows the measurements only. A forecast line that runs below them is cut off.
      min: Math.floor(Math.min(cell.threshold_ah, ...capacities) * 10) / 10,
      max: Math.ceil(Math.max(...capacities) * 10) / 10,
    },
    series: [
      {
        ...measuredPoints('Known', knownOnes, colours.known),
        markLine: cellMarkers(cell, colours),
      },
      measuredPoints('Measured later', laterOnes, colours.later),
      ...methods.map((method, index) => forecastLine(method, cell, colours.methods[index])),
    ],
  };
}

function measuredPoints(
  name: string,
  measurements: Measurement[],
  colour: string,
): ScatterSeriesOption {
  return {
    type: 'scatter',
    name,
    data: measurements.map((measurement) => [measurement.discharge, measurement.capacity_ah]),
    // Naming both numbers makes the tooltip list them as "Discharge" and "Capacity (Ah)".
    dimensions: ['Discharge', 'Capacity (Ah)'],
    encode: { tooltip: [0, 1] },
    symbolSize: 6,
    itemStyle: { color: colour },
  };
}

/** Percent of the first capacity that this cell's threshold marks (backend END_OF_LIFE_SHARE). */
function thresholdSharePercent(cell: CellSummary): number {
  return Math.round((cell.threshold_ah / cell.first_capacity_ah) * 100);
}

/** The dashed threshold line and the vertical line at the measured end of life. */
function cellMarkers(cell: CellSummary, colours: ChartColours): MarkLineComponentOption {
  const markers: NonNullable<MarkLineComponentOption['data']> = [
    {
      yAxis: cell.threshold_ah,
      label: {
        formatter: `${thresholdSharePercent(cell)} % of first capacity`,
        position: 'insideStartBottom',
      },
      lineStyle: { color: colours.mutedText, type: 'dashed' },
    },
  ];
  if (cell.end_of_life !== null) {
    markers.push({
      xAxis: cell.end_of_life,
      label: { formatter: 'measured end of life' },
      lineStyle: { color: colours.text, type: 'solid' },
    });
  }
  return {
    silent: true,
    symbol: 'none',
    // The background keeps a label readable where it crosses points or lines on a narrow screen.
    label: { color: colours.text, backgroundColor: colours.surface, padding: [1, 4] },
    data: markers,
  };
}

/** A forecast line runs to its predicted end of life, or to the last measurement if that is further right. */
function lineEnd(method: MethodPrediction, cell: CellSummary): number {
  const furthest = Math.max(cell.discharges, method.predicted_end_of_life ?? 0);
  return Math.min(furthest, lastDischargeOnChart(cell.discharges));
}

function forecastLine(
  method: MethodPrediction,
  cell: CellSummary,
  colour: string,
): LineSeriesOption {
  const capacityAt = (discharge: number) => method.intercept + method.slope * discharge;
  const end = lineEnd(method, cell);
  const predicted = method.predicted_end_of_life;
  const predictedIsOnChart =
    predicted !== null && predicted <= lastDischargeOnChart(cell.discharges);

  return {
    type: 'line',
    name: method.label,
    data: [
      [1, capacityAt(1)],
      [end, capacityAt(end)],
    ],
    showSymbol: false,
    silent: true,
    lineStyle: { color: colour, width: 2 },
    itemStyle: { color: colour },
    markLine: predictedIsOnChart
      ? {
          silent: true,
          symbol: 'none',
          label: { show: false },
          lineStyle: { color: colour, type: 'dashed' },
          data: [{ xAxis: predicted }],
        }
      : undefined,
  };
}
