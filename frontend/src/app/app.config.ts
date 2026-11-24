import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideEchartsCore } from 'ngx-echarts';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    // ECharts is the largest part of the page. Imported like this it becomes a file of its own
    // that the browser fetches when the first chart appears, not before the page shows.
    provideEchartsCore({ echarts: () => import('./echarts-setup').then((setup) => setup.echarts) }),
  ],
};
