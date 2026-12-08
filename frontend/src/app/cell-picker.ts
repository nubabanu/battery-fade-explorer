// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { Component, input, output } from '@angular/core';

import { CellSummary } from './battery-api';

@Component({
  selector: 'app-cell-picker',
  template: `
    <div class="cells" role="group" aria-label="Battery cell">
      @for (cell of cells(); track cell.id) {
        <button
          type="button"
          [class.selected]="cell.id === selectedId()"
          [attr.aria-pressed]="cell.id === selectedId()"
          (click)="selected.emit(cell.id)"
        >
          <strong>{{ cell.id }}</strong>
          <span>{{ cell.discharges }} discharges</span>
          @if (cell.end_of_life !== null) {
            <span>end of life at {{ cell.end_of_life }}</span>
          } @else {
            <span>end of life not reached</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    .cells {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 0.5rem;
    }

    button {
      display: grid;
      gap: 0.1rem;
      padding: 0.6rem 0.8rem;
      border: 1px solid var(--line);
      border-radius: 0.5rem;
      background: var(--surface);
      color: var(--muted);
      font: inherit;
      font-size: 0.875rem;
      text-align: left;
      cursor: pointer;
    }

    button strong {
      color: var(--text);
      font-size: 1rem;
    }

    button:hover {
      border-color: var(--accent);
    }

    button.selected {
      border-color: var(--accent);
      box-shadow: inset 0 0 0 1px var(--accent);
    }

    button.selected strong {
      color: var(--accent);
    }
  `,
})
export class CellPicker {
  readonly cells = input.required<CellSummary[]>();
  readonly selectedId = input.required<string>();
  readonly selected = output<string>();
}
