import { Component, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { saveOutline, checkmarkCircleOutline } from 'ionicons/icons';
import { BalanceStore } from '@presentation/stores/balance.store';
import { InitializeBalanceUseCase } from '@app/use-cases';
import { NotificationService } from '@infra/services/notification.service';
import { PeriodCheckService } from '@infra/services/period-check.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, DecimalPipe],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-title style="color: #fff; font-weight: 700;">Configuration</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="settings-content">
      <div class="settings-header">
        <div class="settings-icon">👤</div>
        <p class="settings-desc">Personnalisez votre profil et vos préférences</p>
      </div>
 
      <div class="form-section">
        <label class="field-label">NOM D'UTILISATEUR</label>
        <div class="input-wrap">
          <input type="text" [(ngModel)]="userName" class="nkap-input" placeholder="Votre nom">
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">DEVISE</label>
        <div class="currency-grid">
          @for (c of currencies; track c.code) {
            <button class="currency-box" [class.active]="selectedCurrency === c.code" (click)="selectedCurrency = c.code">
              <span class="c-symbol">{{ c.symbol }}</span>
              <span class="c-code">{{ c.code }}</span>
            </button>
          }
        </div>
      </div>

      <div class="section-divider"></div>

      <div class="form-section">
        <label class="field-label">SOLDE INITIAL</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="initialAmount" class="nkap-input" placeholder="0">
          <span class="currency">{{ selectedCurrency }}</span>
        </div>
        <p class="field-hint">Le montant total dont vous disposez</p>
      </div>
 
      <div class="form-section">
        <label class="field-label">SEUIL CRITIQUE</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="criticalThreshold" class="nkap-input" placeholder="0">
          <span class="currency">{{ selectedCurrency }}</span>
        </div>
        <p class="field-hint">Alerte quand le solde passe sous ce montant</p>
      </div>
 
      <div class="alert-preview">
        <div class="alert-icon">⚠️</div>
        <div>
          <p class="alert-title">Aperçu de la notification</p>
          <p class="alert-msg">« Attention ! Votre solde est passé en dessous de {{ criticalThreshold | number:'1.0-0':'fr-FR' }} {{ selectedCurrency }} »</p>
        </div>
      </div>
 
      <!-- Success message -->
      @if (saved) {
        <div class="success-banner">
          <ion-icon name="checkmark-circle-outline"></ion-icon>
          <span>Configuration sauvegardée !</span>
        </div>
      }

      <!-- Notification Controls -->
      <div class="section-divider"></div>
      <div class="form-section">
        <label class="field-label">NOTIFICATIONS</label>
        <div style="display: flex; gap: 12px; margin-top: 8px;">
          <ion-button expand="block" shape="round" color="tertiary" fill="outline" style="flex: 1;" (click)="testNotification()">
            Tester
          </ion-button>
          <ion-button expand="block" shape="round" color="tertiary" fill="outline" style="flex: 1;" (click)="requestPermissions()">
            Permissions
          </ion-button>
        </div>
        <p class="field-hint">Vérifiez si les notifications fonctionnent</p>
      </div>

      <!-- New Month Section -->
      <div class="section-divider"></div>
      <div class="form-section">
        <label class="field-label">GESTION DES PÉRIODES</label>
        <div class="period-card">
          <div class="period-info">
            <span class="period-icon">📅</span>
            <div>
              <p class="period-title">Démarrer un nouveau mois</p>
              <p class="period-desc">Remet les budgets récurrents à 0 et avance les dates</p>
            </div>
          </div>
          <ion-button shape="round" color="warning" fill="outline" size="small" (click)="startNewMonth()">
            Renouveler
          </ion-button>
        </div>
      </div>

      <div class="form-section">
        <ion-button expand="block" shape="round" color="success" (click)="save()" [disabled]="saving || !userName.trim()" class="save-btn">
          {{ saving ? 'Sauvegarde...' : 'Sauvegarder' }}
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .settings-content { --background: #0f172a; --color: #fff; }
    .settings-header { text-align: center; margin-bottom: 24px; }
    .settings-icon { font-size: 56px; margin: 24px 0 8px; }
    .settings-desc { color: #94a3b8; font-size: 14px; padding: 0 40px; }
    .form-section { padding: 0 20px; margin-bottom: 20px; }
    .field-label { display: block; font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; margin-bottom: 8px; }
    .input-wrap { position: relative; }
    .nkap-input {
      width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px; padding: 16px 80px 16px 20px; font-size: 20px; font-weight: 700;
      color: #fff; outline: none; transition: all 0.3s; box-sizing: border-box;
      &:focus { border-color: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.1); }
    }
    .currency-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .currency-box {
      padding: 12px 8px; border-radius: 12px; background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.08); color: #94a3b8; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.3); color: #4ade80; }
      .c-symbol { font-size: 16px; font-weight: 700; }
      .c-code { font-size: 10px; font-weight: 600; opacity: 0.6; }
    }
    .section-divider { height: 1px; background: rgba(255,255,255,0.05); margin: 32px 20px; }
    .currency { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); color: #64748b; font-weight: 500; font-size: 14px; }
    .field-hint { color: #475569; font-size: 12px; margin: 8px 0 0 4px; }
    .alert-preview {
      margin: 0 20px 24px; padding: 16px; border-radius: 16px; display: flex; gap: 12px; align-items: flex-start;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-left: 4px solid #fbbf24;
    }
    .alert-icon { font-size: 24px; }
    .alert-title { font-weight: 600; font-size: 13px; color: #fcd34d; }
    .alert-msg { color: #94a3b8; font-size: 12px; margin-top: 4px; }
    .success-banner {
      margin: 0 20px 20px; padding: 14px 16px; border-radius: 14px; display: flex; align-items: center; gap: 10px;
      background: rgba(34,197,94,0.15); border: 1px solid rgba(34,197,94,0.3); color: #4ade80;
      font-size: 14px; font-weight: 500;
      ion-icon { font-size: 20px; }
    }
    .save-btn { --border-radius: 16px; height: 56px; font-size: 18px; font-weight: 700;
      --background: linear-gradient(135deg, #22c55e, #16a34a);
      --box-shadow: 0 8px 24px rgba(34,197,94,0.3);
    }
    .period-card {
      display: flex; justify-content: space-between; align-items: center; padding: 16px;
      border-radius: 16px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
    }
    .period-info { display: flex; align-items: center; gap: 12px; flex: 1; }
    .period-icon { font-size: 28px; }
    .period-title { font-weight: 600; font-size: 14px; color: #fff; }
    .period-desc { color: #64748b; font-size: 11px; margin-top: 2px; }
  `],
})
export class SettingsPage {
  private balanceStore = inject(BalanceStore);
  private initBalance = inject(InitializeBalanceUseCase);
  private notificationService = inject(NotificationService);
  private periodCheck = inject(PeriodCheckService);
  private toastCtrl = inject(ToastController);

  userName = '';
  initialAmount = 0;
  criticalThreshold = 50000;
  selectedCurrency = 'FCFA';
  saving = false;
  saved = false;

  currencies = [
    { code: 'FCFA', symbol: 'FCFA' },
    { code: 'EUR', symbol: '€' },
    { code: 'USD', symbol: '$' },
    { code: 'XAF', symbol: 'XAF' },
  ];

  ionViewWillEnter() {
    const balance = this.balanceStore.balance();
    if (balance) {
      this.userName = balance.userName || '';
      this.initialAmount = balance.currentAmount;
      this.criticalThreshold = balance.criticalThreshold;
      this.selectedCurrency = balance.currency;
    }
    this.saved = false;
  }

  async save() {
    this.saving = true;
    this.saved = false;
    try {
      const result = await this.initBalance.execute({
        userName: this.userName,
        initialAmount: this.initialAmount,
        criticalThreshold: this.criticalThreshold,
        currency: this.selectedCurrency as any,
      });
      this.balanceStore.setBalance(result);
      this.saved = true;

      const toast = await this.toastCtrl.create({
        message: '✅ Configuration sauvegardée !',
        duration: 2000,
        position: 'top',
        color: 'success',
      });
      await toast.present();
    } catch (err) {
      console.error('[NKAP] Settings save error:', err);
      const toast = await this.toastCtrl.create({
        message: '❌ Erreur lors de la sauvegarde',
        duration: 2000,
        position: 'top',
        color: 'danger',
      });
      await toast.present();
    }
    this.saving = false;
  }

  async testNotification() {
    await this.notificationService.notifyTransactionRecorded('income', 15000, 'Test de notification');
    const toast = await this.toastCtrl.create({
      message: '🔔 Notification de test envoyée',
      duration: 2000,
      position: 'top',
      color: 'dark',
    });
    await toast.present();
  }

  async requestPermissions() {
    await this.notificationService.initialize();
    const toast = await this.toastCtrl.create({
      message: '📲 Demande de permission envoyée',
      duration: 2000,
      position: 'top',
      color: 'dark',
    });
    await toast.present();
  }

  async startNewMonth() {
    try {
      const count = await this.periodCheck.forceRenewAll();
      const msg = count > 0
        ? `✅ ${count} budget(s) renouvelé(s) pour le nouveau mois`
        : 'ℹ️ Aucun budget récurrent à renouveler';
      const toast = await this.toastCtrl.create({
        message: msg,
        duration: 3000,
        position: 'top',
        color: count > 0 ? 'success' : 'dark',
      });
      await toast.present();
    } catch (err) {
      console.error('[NKAP] New month error:', err);
      const toast = await this.toastCtrl.create({
        message: '❌ Erreur lors du renouvellement',
        duration: 2000,
        position: 'top',
        color: 'danger',
      });
      await toast.present();
    }
  }
}
