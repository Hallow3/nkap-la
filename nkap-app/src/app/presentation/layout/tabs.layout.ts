import { Component } from '@angular/core';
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

        <ion-tab-button disabled class="add-button-placeholder">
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
    }
    ion-tab-button {
      --color: #64748b;
      --color-selected: #4ade80;
    }
    .add-button-placeholder {
      position: relative;
    }
  `],
})
export class TabsLayout {
    constructor() {
        addIcons({ home, time, wallet, settings, add });
    }
}
