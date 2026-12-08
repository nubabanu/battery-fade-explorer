// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

import { Injectable, signal } from '@angular/core';

/** Tells the charts whether the system asks for a dark page, and when that changes. */
@Injectable({ providedIn: 'root' })
export class ColourScheme {
  private readonly query = window.matchMedia('(prefers-color-scheme: dark)');

  readonly dark = signal(this.query.matches);

  constructor() {
    this.query.addEventListener('change', (event) => this.dark.set(event.matches));
  }
}
