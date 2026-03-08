import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton,
  IonBackButton, IonButtons, IonTextarea, NavController, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline } from 'ionicons/icons';
import { AddIncomeUseCase, UpdateTransactionUseCase } from '@app/use-cases';
import { Router } from '@angular/router';
import { IncomeType } from '@domain/entities';

@Component({
  selector: 'app-income-form',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonBackButton, IonButtons],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start"><ion-back-button defaultHref="/dashboard" style="color: #94a3b8;"></ion-back-button></ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;" [innerText]="isEditMode ? 'Modifier l\\'Entrée' : 'Nouvelle Entrée'"></ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="form-content">
      <!-- Amount Display -->
      <div class="amount-display income">
        <p class="amount-label">Montant de l'entrée</p>
        <div class="amount-value">{{ amount | number:'1.0-0':'fr-FR' }} <span>FCFA</span></div>
      </div>

      <div class="form-section">
        <label class="field-label">TYPE D'ENTRÉE</label>
        <div class="type-grid">
          <button class="type-card" [class.active]="type === 'ravitaillement'" (click)="type = 'ravitaillement'">
            <span class="type-icon">💰</span>
            <p class="type-name income">Ravitaillement</p>
            <p class="type-desc">Salaire, revenu</p>
          </button>
          <button class="type-card" [class.active]="type === 'emprunt'" (click)="type = 'emprunt'">
            <span class="type-icon">🤝</span>
            <p class="type-name">Emprunt</p>
            <p class="type-desc">Argent emprunté</p>
          </button>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">MONTANT</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="amount" class="nkap-input" placeholder="0">
          <span class="currency">FCFA</span>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">ORIGINE</label>
        <input type="text" [(ngModel)]="source" class="nkap-input full" placeholder="D'où provient cet argent ?">
      </div>

      <div class="form-section">
        <label class="field-label">DATE</label>
        <div class="input-wrap">
          <input type="date" [(ngModel)]="date" class="nkap-input full">
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">NOTE <span class="optional">(optionnel)</span></label>
        <textarea [(ngModel)]="note" class="nkap-input full textarea" placeholder="Ajouter une note..."></textarea>
      </div>

      <div class="form-actions">
        <ion-button expand="block" shape="round" color="success" (click)="save()" [disabled]="!isValid()" class="save-btn" [innerText]="isEditMode ? '✓ Mettre à jour' : '✓ Enregistrer l\\'entrée'">
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .form-content { --background: #0f172a; --color: #fff; }
    .amount-display {
      margin: 8px 20px 24px; padding: 32px; border-radius: 24px; text-align: center;
      &.income { background: linear-gradient(135deg, rgba(6,78,59,0.4), rgba(6,78,59,0.2)); border: 1px solid rgba(16,185,129,0.15); }
    }
    .amount-label { font-size: 13px; color: rgba(52,211,153,0.7); margin-bottom: 8px; }
    .amount-value { font-size: 40px; font-weight: 800; color: #34d399; span { font-size: 18px; color: rgba(52,211,153,0.5); } }
    .form-section { padding: 0 20px; margin-bottom: 20px; }
    .field-label { display: block; font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; margin-bottom: 8px; .optional { font-weight: 400; text-transform: none; letter-spacing: 0; } }
    .type-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .type-card {
      padding: 16px; border-radius: 16px; text-align: center; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      &.active { border: 2px solid rgba(52,211,153,0.4); background: rgba(52,211,153,0.1); }
    }
    .type-icon { font-size: 32px; display: block; margin-bottom: 8px; }
    .type-name { font-weight: 700; font-size: 13px; color: #94a3b8; &.income { color: #34d399; } }
    .type-desc { font-size: 10px; color: #475569; margin-top: 2px; }
    .input-wrap { position: relative; }
    .nkap-input {
      width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px; padding: 16px 80px 16px 20px; font-size: 18px; font-weight: 700;
      color: #fff; outline: none; box-sizing: border-box;
      &:focus { border-color: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.1); }
      &.full { padding-right: 20px; font-size: 14px; font-weight: 400; }
      &.textarea { height: 80px; resize: none; font-family: inherit; }
    }
    .currency { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); color: #64748b; }
    .form-actions { padding: 0 20px 32px; margin-top: 32px; }
    .save-btn { --border-radius: 16px; height: 56px; font-size: 18px; font-weight: 700;
      --background: linear-gradient(135deg, #10b981, #059669); --box-shadow: 0 8px 24px rgba(16,185,129,0.3);
    }
  `],
})
export class IncomeFormPage {
  private addIncome = inject(AddIncomeUseCase);
  private updateTx = inject(UpdateTransactionUseCase);
  private navCtrl = inject(NavController);
  private router = inject(Router);
  private toastCtrl = inject(ToastController);

  type: IncomeType = 'ravitaillement';
  amount = 0;
  source = '';
  note = '';
  date = new Date().toISOString().split('T')[0];
  isEditMode = false;
  editingTransaction?: any;

  constructor() { addIcons({ chevronBackOutline }); }

  ionViewWillEnter() {
    const state = this.router.getCurrentNavigation()?.extras.state;
    if (state?.['transaction']) {
      this.isEditMode = true;
      this.editingTransaction = state['transaction'];
      this.type = this.editingTransaction.type;
      this.amount = this.editingTransaction.amount;
      this.source = this.editingTransaction.source;
      this.note = this.editingTransaction.note || '';
      this.date = new Date(this.editingTransaction.createdAt).toISOString().split('T')[0];
    }
  }

  isValid(): boolean { return this.amount > 0 && this.source.length > 0; }

  async save() {
    if (!this.isValid()) return;

    if (this.isEditMode && this.editingTransaction) {
      await this.updateTx.execute(this.editingTransaction, {
        type: this.type,
        amount: this.amount,
        source: this.source,
        note: this.note || undefined,
      } as any);
      const toast = await this.toastCtrl.create({ message: '✅ Entrée mise à jour !', duration: 2000, position: 'top', color: 'success' });
      await toast.present();
    } else {
      await this.addIncome.execute({
        type: this.type,
        amount: this.amount,
        source: this.source,
        note: this.note || undefined,
        createdAt: new Date(this.date).toISOString()
      });
      const toast = await this.toastCtrl.create({ message: '✅ Entrée enregistrée !', duration: 2000, position: 'top', color: 'success' });
      await toast.present();
    }
    this.navCtrl.back();
  }
}
