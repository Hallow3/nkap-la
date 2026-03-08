import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonButton, IonIcon,
  NavController, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, personOutline, walletOutline } from 'ionicons/icons';
import { InitializeBalanceUseCase } from '@app/use-cases/initialize-balance.use-case';
import { BalanceStore } from '@presentation/stores/balance.store';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonButton, IonIcon],
  template: `
    <ion-content [fullscreen]="true" class="onboarding-content">
      <div class="onboarding-wrap">
        <div class="logo-area">
          <div class="logo-box">
            <span class="logo-emoji">💸</span>
          </div>
          <h1 class="welcome-title">Bienvenue sur Nkap-la</h1>
          <p class="welcome-desc">Commençons par faire connaissance pour personnaliser votre expérience.</p>
        </div>

        <div class="form-area">
          <div class="nkap-input-group">
            <label class="field-label">COMMENT DEVONS-NOUS VOUS APPELER ?</label>
            <div class="input-wrap">
              <ion-icon name="person-outline"></ion-icon>
              <input type="text" [(ngModel)]="userName" class="nkap-input" placeholder="Votre nom ou pseudo">
            </div>
          </div>

          <div class="nkap-input-group">
            <label class="field-label">CHOISISSEZ VOTRE DEVISE PAR DÉFAUT</label>
            <div class="currency-grid">
              @for (c of currencies; track c) {
                <button class="currency-btn" [class.active]="selectedCurrency === c" (click)="selectedCurrency = c">
                  {{ c }}
                </button>
              }
            </div>
          </div>
        </div>

        <div class="footer-area">
          <ion-button expand="block" shape="round" color="success" (click)="start()" [disabled]="!userName.trim()" class="start-btn">
            Commencer l'aventure <ion-icon name="arrow-forward-outline" slot="end"></ion-icon>
          </ion-button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .onboarding-content { --background: #0f172a; --color: #fff; }
    .onboarding-wrap { height: 100%; display: flex; flex-direction: column; justify-content: space-between; padding: 40px 24px; }
    .logo-area { text-align: center; padding-top: 40px; }
    .logo-box {
      width: 80px; height: 80px; background: rgba(74,222,128,0.1); border-radius: 24px;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 24px;
      border: 1px solid rgba(74,222,128,0.2);
    }
    .logo-emoji { font-size: 40px; }
    .welcome-title { font-size: 28px; font-weight: 800; margin-bottom: 12px; color: #fff; }
    .welcome-desc { color: #94a3b8; font-size: 15px; line-height: 1.5; }
    .form-area { margin: 40px 0; }
    .nkap-input-group { margin-bottom: 32px; }
    .field-label { display: block; font-size: 11px; font-weight: 700; color: #64748b; letter-spacing: 1px; margin-bottom: 12px; text-transform: uppercase; }
    .input-wrap {
      position: relative; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      border-radius: 16px; padding: 16px 20px; display: flex; align-items: center; gap: 12px;
      &:focus-within { border-color: #4ade80; background: rgba(74,222,128,0.03); }
      ion-icon { font-size: 20px; color: #64748b; }
    }
    .nkap-input {
      background: transparent; border: none; color: #fff; font-size: 16px; font-weight: 600; outline: none; width: 100%;
      &::placeholder { color: #475569; }
    }
    .currency-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .currency-btn {
      padding: 12px 0; border-radius: 12px; font-weight: 700; font-size: 13px; color: #94a3b8;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); transition: all 0.2s;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.3); color: #4ade80; transform: translateY(-2px); }
    }
    .start-btn { --border-radius: 16px; height: 56px; font-size: 16px; font-weight: 700; text-transform: none;
      --background: linear-gradient(135deg, #10b981, #059669); --box-shadow: 0 8px 24px rgba(16,185,129,0.3);
    }
  `],
})
export class OnboardingPage {
  private initBalance = inject(InitializeBalanceUseCase);
  private balanceStore = inject(BalanceStore);
  private navCtrl = inject(NavController);
  private toastCtrl = inject(ToastController);

  userName = '';
  selectedCurrency = 'FCFA';
  currencies = ['FCFA', 'EUR', 'USD', 'XAF'];

  constructor() {
    addIcons({ arrowForwardOutline, personOutline, walletOutline });
  }

  async start() {
    if (!this.userName.trim()) return;

    try {
      const balance = await this.initBalance.execute({
        initialAmount: 0,
        criticalThreshold: 5000,
        currency: this.selectedCurrency as any,
        userName: this.userName.trim()
      });
      this.balanceStore.setBalance(balance);
      this.navCtrl.navigateRoot('/dashboard');
    } catch (e) {
      const toast = await this.toastCtrl.create({ message: 'Erreur lors de l\'initialisation', duration: 2000, color: 'danger' });
      await toast.present();
    }
  }
}
