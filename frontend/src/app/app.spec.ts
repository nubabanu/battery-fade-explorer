// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Zuhal Karadavut

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { App } from './app';

// No data is delivered in these tests, so no chart is created: jsdom has no canvas to draw one on.
describe('App', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('renders the title', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toContain('Battery fade explorer');
  });

  it('asks the API for the cells and the backtest when it starts', () => {
    TestBed.createComponent(App);

    http.expectOne('/api/cells');
    http.expectOne('/api/backtest');
  });

  it('shows a message when the API cannot be reached', () => {
    const fixture = TestBed.createComponent(App);
    http.expectOne('/api/cells').error(new ProgressEvent('error'));
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'The API cannot be reached',
    );
  });
});
