import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { APP_INITIALIZER, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';

import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';
import { initializeDatabase } from './app/infrastructure/database/drizzle-client';

// Register French locale for pipes (number, date, currency)
registerLocaleData(localeFr, 'fr-FR');

// Initialize database before app starts
function initApp() {
  return async () => {
    try {
      await initializeDatabase();
      console.log('NKAP Database initialized ✅');
    } catch (error) {
      console.warn('Database init skipped (browser mode) — SQLite requires Capacitor native runtime.');
    }
  };
}

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    provideIonicAngular({ mode: 'ios' }),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    {
      provide: APP_INITIALIZER,
      useFactory: initApp,
      multi: true,
    },
  ],
});
