// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';

import { backtestChartOption, percent, rowsByShare } from './backtest-chart-option';
import { Backtest } from './battery-api';
import { ColourScheme } from './colour-scheme';

@Component({
  selector: 'app-backtest-table',
  imports: [DecimalPipe, NgxEchartsDirective],
  template: `
    <h2>How far off, on average?</h2>
    <p>
      Mean absolute error in discharges over all cells, depending on how much of a cell's measured
      life was already known.
    </p>

    <div class="backtest">
      <table>
        <thead>
          <tr>
            <th scope="col">Share of life known</th>
            @for (method of methods(); track method.method) {
              <th scope="col">{{ method.label }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.share) {
            <tr>
              <th scope="row">{{ percent(row.share) }}</th>
              @for (result of row.results; track result.method) {
                <td>
                  @if (result.mean_absolute_error !== null) {
                    {{ result.mean_absolute_error | number: '1.1-1' }}
                  } @else {
                    no forecast for {{ result.cells_without_prediction }}
                    {{ result.cells_without_prediction === 1 ? 'cell' : 'cells' }}
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>

      <div
        echarts
        class="chart"
        role="img"
        aria-label="Mean absolute error of each method by share of life known; the same numbers as in the table"
        [options]="chartOption()"
      ></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    h2 {
      margin: 0;
      font-size: 1.25rem;
    }

    p {
      margin: 0.25rem 0 1rem;
      color: var(--muted);
    }

    .backtest {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
      gap: 1.5rem;
      align-items: start;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-variant-numeric: tabular-nums;
    }

    th,
    td {
      padding: 0.45rem 0.5rem;
      border-bottom: 1px solid var(--line);
      text-align: right;
    }

    th:first-child {
      text-align: left;
    }

    thead th {
      color: var(--muted);
      font-size: 0.875rem;
      font-weight: 600;
    }

    tbody th {
      font-weight: 400;
    }

    .chart {
      min-width: 0;
      height: 17rem;
    }
  `,
})
export class BacktestTable {
  readonly backtest = input.required<Backtest>();

  private readonly colourScheme = inject(ColourScheme);

  protected readonly rows = computed(() => rowsByShare(this.backtest().summary));
  protected readonly methods = computed(() => this.rows()[0]?.results ?? []);
  protected readonly chartOption = computed(() =>
    backtestChartOption(this.rows(), this.colourScheme.dark()),
  );
  protected readonly percent = percent;
}
