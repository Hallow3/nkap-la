import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  IonButtons, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { saveOutline, checkmarkCircleOutline } from 'ionicons/icons';
import { BalanceStore } from '@presentation/stores/balance.store';
import { InitializeBalanceUseCase } from '@app/use-cases';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonButtons],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-title style="color: #fff; font-weight: 700;">Configuration</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="settings-content">
      <div class="settings-icon">💰</div>
      <p class="settings-desc">Configurez votre solde initial et le seuil d'alerte</p>

      <div class="form-section">
        <label class="field-label">SOLDE INITIAL</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="initialAmount" class="nkap-input" placeholder="0">
          <span class="currency">FCFA</span>
        </div>
        <p class="field-hint">Le montant que vous avez actuellement</p>
      </div>

      <div class="form-section">
        <label class="field-label">SEUIL CRITIQUE</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="criticalThreshold" class="nkap-input" placeholder="0">
          <span class="currency">FCFA</span>
        </div>
        <p class="field-hint">Notification en dessous de ce montant</p>
      </div>

      <div class="alert-preview">
        <div class="alert-icon">⚠️</div>
        <div>
          <p class="alert-title">Aperçu de la notification</p>
          <p class="alert-msg">« Attention ! Votre solde est passé en dessous de {{ criticalThreshold | number:'1.0-0':'fr-FR' }} FCFA »</p>
        </div>
      </div>

      <!-- Success message -->
      @if (saved) {
        <div class="success-banner">
          <ion-icon name="checkmark-circle-outline"></ion-icon>
          <span>Configuration sauvegardée avec succès !</span>
        </div>
      }

      <div class="form-section">
        <ion-button expand="block" shape="round" color="success" (click)="save()" [disabled]="saving" class="save-btn">
          {{ saving ? 'Sauvegarde...' : 'Sauvegarder' }}
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .settings-content { --background: #0f172a; --color: #fff; }
    .settings-icon { text-align: center; font-size: 56px; margin: 24px 0 8px; }
    .settings-desc { text-align: center; color: #94a3b8; font-size: 14px; padding: 0 40px; margin-bottom: 32px; }
    .form-section { padding: 0 20px; margin-bottom: 20px; }
    .field-label { display: block; font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; margin-bottom: 8px; }
    .input-wrap { position: relative; }
    .nkap-input {
      width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px; padding: 16px 80px 16px 20px; font-size: 20px; font-weight: 700;
      color: #fff; outline: none; transition: all 0.3s; box-sizing: border-box;
      &:focus { border-color: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.1); }
    }
    .currency { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); color: #64748b; font-weight: 500; }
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
  `],
})
export class SettingsPage {
  private balanceStore = inject(BalanceStore);
  private initBalance = inject(InitializeBalanceUseCase);
  private toastCtrl = inject(ToastController);

  initialAmount = 0;
  criticalThreshold = 50000;
  saving = false;
  saved = false;

  ionViewWillEnter() {
    const balance = this.balanceStore.balance();
    if (balance) {
      this.initialAmount = balance.currentAmount;
      this.criticalThreshold = balance.criticalThreshold;
    }
    this.saved = false;
  }

  async save() {
    this.saving = true;
    this.saved = false;
    try {
      const result = await this.initBalance.execute({
        initialAmount: this.initialAmount,
        criticalThreshold: this.criticalThreshold,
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
}
