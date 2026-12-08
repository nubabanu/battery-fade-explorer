// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Zuhal Karadavut

/** A canvas cannot read the page's CSS variables, so the charts get their colours from here. */
export interface ChartColours {
  text: string;
  mutedText: string;
  surface: string;
  gridLine: string;
  axisLine: string;
  known: string;
  later: string;
  /** One per forecast method, in the order the API lists them. */
  methods: string[];
}

const light: ChartColours = {
  text: '#0b0b0b',
  mutedText: '#52514e',
  surface: '#ffffff',
  gridLine: '#e1e0d9',
  axisLine: '#c3c2b7',
  known: '#2a78d6',
  later: '#c3c2b7',
  methods: ['#eb6834', '#199e70'],
};

const dark: ChartColours = {
  text: '#f0efec',
  mutedText: '#c3c2b7',
  surface: '#1a1a19',
  gridLine: '#2c2c2a',
  axisLine: '#383835',
  known: '#3987e5',
  later: '#5f5e59',
  methods: ['#d95926', '#199e70'],
};

export function chartColours(darkScheme: boolean): ChartColours {
  return darkScheme ? dark : light;
}

/** The quiet axis look both charts share. */
export function axisLook(colours: ChartColours) {
  return {
    nameTextStyle: { color: colours.mutedText },
    axisLabel: { color: colours.mutedText, hideOverlap: true },
    axisLine: { lineStyle: { color: colours.axisLine } },
    splitLine: { lineStyle: { color: colours.gridLine } },
  };
}
