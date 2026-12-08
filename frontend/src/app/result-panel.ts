// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { Component, input } from '@angular/core';

import { CellSummary, MethodPrediction, Prediction } from './battery-api';
import { describeError } from './describe-error';
import { lastDischargeOnChart } from './fade-chart-option';

@Component({
  selector: 'app-result-panel',
  template: `
    <h2>End of life</h2>
    <dl>
      <dt>Measured</dt>
      <dd>
        @if (cell().end_of_life !== null) {
          <strong>discharge {{ cell().end_of_life }}</strong>
        } @else {
          not reached in the measurements
        }
      </dd>

      @if (prediction(); as prediction) {
        @for (method of prediction.methods; track method.method) {
          <dt>{{ method.label }}</dt>
          <dd>
            @if (method.predicted_end_of_life !== null) {
              <strong>discharge {{ method.predicted_end_of_life }}</strong>
            }
            <span>{{ describe(method) }}</span>
          </dd>
        }
      }
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }

    h2 {
      margin: 0 0 0.75rem;
      font-size: 1rem;
    }

    dl {
      margin: 0;
    }

    dt {
      color: var(--muted);
      font-size: 0.875rem;
    }

    dd {
      display: grid;
      margin: 0 0 0.9rem;
    }
  `,
})
export class ResultPanel {
  readonly cell = input.required<CellSummary>();
  readonly prediction = input.required<Prediction | null>();

  protected describe(method: MethodPrediction): string {
    return describeError(method, lastDischargeOnChart(this.cell().discharges));
  }
}
