import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { home, time, wallet, settings, add } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom" class="nkap-tab-bar">
        <ion-tab-button tab="dashboard">
          <ion-icon name="home"></ion-icon>
          <ion-label>Accueil</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="history">
          <ion-icon name="time"></ion-icon>
          <ion-label>Historique</ion-label>
        </ion-tab-button>

        <ion-tab-button class="fab-tab" (click)="goToExpense($event)">
          <div class="fab-circle">
            <ion-icon name="add"></ion-icon>
          </div>
        </ion-tab-button>

        <ion-tab-button tab="budgets">
          <ion-icon name="wallet"></ion-icon>
          <ion-label>Budgets</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="settings">
          <ion-icon name="settings"></ion-icon>
          <ion-label>Réglages</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  styles: [`
    .nkap-tab-bar {
      --background: rgba(15, 23, 42, 0.95);
      --border: 1px solid rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(20px);
      padding-bottom: env(safe-area-inset-bottom);
      overflow: visible;
      contain: none;
    }
    ion-tab-button {
      --color: #64748b;
      --color-selected: #4ade80;
    }
    .fab-tab {
      --color: #fff;
      position: relative;
      overflow: visible;
    }
    .fab-circle {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: linear-gradient(135deg, #4ade80, #16a34a);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 24px rgba(34, 197, 94, 0.4);
      z-index: 20;
      // margin-top: -30px;
      border: 4px solid #0f172a;
      ion-icon {
        font-size: 28px;
        color: #fff;
      }
    }
  `],
})
export class TabsLayout {
  constructor(private router: Router) {
    addIcons({ home, time, wallet, settings, add });
  }

  goToExpense(event: Event) {
    event.stopPropagation();
    event.preventDefault();
    this.router.navigate(['/expense/new']);
  }
}
