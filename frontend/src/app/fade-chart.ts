// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { Component, computed, inject, input } from '@angular/core';
import { NgxEchartsDirective } from 'ngx-echarts';

import { CellDetail, Prediction } from './battery-api';
import { ColourScheme } from './colour-scheme';
import { fadeChartOption } from './fade-chart-option';

@Component({
  selector: 'app-fade-chart',
  imports: [NgxEchartsDirective],
  template: `
    <div
      echarts
      class="chart"
      role="img"
      attr.aria-label="Capacity of cell {{ cell().id }} at each discharge, with the forecast lines"
      [options]="option()"
    ></div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .chart {
      height: 26rem;
    }
  `,
})
export class FadeChart {
  readonly cell = input.required<CellDetail>();
  readonly prediction = input.required<Prediction | null>();
  readonly known = input.required<number>();

  private readonly colourScheme = inject(ColourScheme);

  protected readonly option = computed(() =>
    fadeChartOption(this.cell(), this.prediction(), this.known(), this.colourScheme.dark()),
  );
}
