import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { NotificationService } from '@infra/services/notification.service';
import { PeriodCheckService } from '@infra/services/period-check.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AppComponent {
  private notificationService = inject(NotificationService);
  private periodCheck = inject(PeriodCheckService);

  constructor() {
    this.initApp();
  }

  private async initApp() {
    // Request notification permissions
    try {
      await this.notificationService.initialize();
    } catch (err) {
      console.warn('[NKAP] Notification init failed:', err);
    }

    // Auto-renew expired recurring budgets
    try {
      const renewed = await this.periodCheck.checkAndRenew();
      if (renewed > 0) {
        console.log('[NKAP] Auto-renewed', renewed, 'expired budgets');
      }
    } catch (err) {
      console.warn('[NKAP] Period check failed:', err);
    }
  }
}
