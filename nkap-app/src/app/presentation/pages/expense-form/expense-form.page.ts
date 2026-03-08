import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  IonBackButton, IonButtons, IonAlert, NavController, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronDownOutline, addCircleOutline } from 'ionicons/icons';
import { AddExpenseUseCase, ManageBudgetUseCase, UpdateTransactionUseCase } from '@app/use-cases';
import { Router } from '@angular/router';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { ExpenseType, Budget, Category } from '@domain/entities';

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonBackButton, IonButtons, IonAlert],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start"><ion-back-button defaultHref="/dashboard" style="color: #94a3b8;"></ion-back-button></ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;" [innerText]="isEditMode ? 'Modifier la Sortie' : 'Nouvelle Sortie'"></ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="form-content">
      <div class="amount-display expense">
        <p class="amount-label">Montant de la sortie</p>
        <div class="amount-value">{{ amount | number:'1.0-0':'fr-FR' }} <span>FCFA</span></div>
      </div>

      <!-- Type de sortie -->
      <div class="form-section">
        <label class="field-label">TYPE DE SORTIE</label>
        <div class="type-grid">
          <button class="type-card" [class.active]="type === 'depense'" (click)="type = 'depense'">
            <span class="type-icon">🛒</span>
            <p class="type-name expense">Dépense</p>
            <p class="type-desc">Achat, facture</p>
          </button>
          <button class="type-card" [class.active]="type === 'pret'" (click)="type = 'pret'">
            <span class="type-icon">🤲</span>
            <p class="type-name">Prêt</p>
            <p class="type-desc">Argent prêté</p>
          </button>
        </div>
      </div>

      <!-- Montant -->
      <div class="form-section">
        <label class="field-label">MONTANT</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="amount" class="nkap-input" placeholder="0">
          <span class="currency">FCFA</span>
        </div>
      </div>

      <!-- Objectif / Motif -->
      <div class="form-section">
        <label class="field-label">OBJECTIF / MOTIF</label>
        <input type="text" [(ngModel)]="purpose" class="nkap-input full" placeholder="À quoi sert cette sortie ?">
      </div>

      <!-- Budget concerné -->
      <div class="form-section">
        <label class="field-label">BUDGET CONCERNÉ</label>
        <div class="budget-select">
          @for (b of budgets; track b.id) {
            <button class="budget-option" [class.active]="selectedBudgetId === b.id" (click)="selectedBudgetId = b.id">
              <span class="bo-icon" [style.background]="getCategoryColor(b.categoryId) + '20'">{{ getCategoryIcon(b.categoryId) }}</span>
              <div class="bo-details">
                <p class="bo-name">{{ getCategoryName(b.categoryId) }}</p>
                <div class="bo-progress-wrap">
                  <div class="bo-progress-bar">
                    <div class="bo-progress-fill" [style.width.%]="(b.spent/b.amount)*100" [style.background]="getCategoryColor(b.categoryId)"></div>
                  </div>
                  <p class="bo-info">{{ b.spent | number:'1.0-0' }} / {{ b.amount | number:'1.0-0' }} FCFA</p>
                </div>
              </div>
            </button>
          }
          <button class="budget-option" [class.active]="selectedBudgetId === 0" (click)="selectedBudgetId = 0">
            <span class="bo-icon no-budget">🚫</span>
            <div class="bo-details">
              <p class="bo-name">Hors budget</p>
              <p class="bo-info">Ne sera lié à aucun budget spécifique</p>
            </div>
          </button>
        </div>
      </div>

      <!-- Destination -->
      <div class="form-section">
        <label class="field-label">DESTINATION</label>
        <input type="text" [(ngModel)]="destination" class="nkap-input full" placeholder="Où va cet argent ?">
      </div>

      <div class="form-section">
        <label class="field-label">DATE</label>
        <div class="input-wrap">
          <input type="date" [(ngModel)]="date" class="nkap-input full">
        </div>
      </div>

      <div class="form-actions">
        <ion-button expand="block" shape="round" color="danger" (click)="save()" [disabled]="!isValid()" class="save-btn" [innerText]="isEditMode ? '✓ Mettre à jour' : '✓ Enregistrer la sortie'">
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .form-content { --background: #0f172a; --color: #fff; }
    .amount-display {
      margin: 8px 20px 24px; padding: 32px; border-radius: 24px; text-align: center;
      &.expense { background: linear-gradient(135deg, rgba(127,29,29,0.4), rgba(127,29,29,0.2)); border: 1px solid rgba(244,63,94,0.15); }
    }
    .amount-label { font-size: 13px; color: rgba(251,113,133,0.7); margin-bottom: 8px; }
    .amount-value { font-size: 40px; font-weight: 800; color: #fb7185; span { font-size: 18px; color: rgba(251,113,133,0.5); } }
    .form-section { padding: 0 20px; margin-bottom: 20px; }
    .field-label { display: block; font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; margin-bottom: 8px; }
    .type-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .type-card {
      padding: 16px; border-radius: 16px; text-align: center; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      &.active { border: 2px solid rgba(244,63,94,0.4); background: rgba(244,63,94,0.1); }
    }
    .type-icon { font-size: 32px; display: block; margin-bottom: 8px; }
    .type-name { font-weight: 700; font-size: 13px; color: #94a3b8; &.expense { color: #fb7185; } }
    .type-desc { font-size: 10px; color: #475569; margin-top: 2px; }
    .input-wrap { position: relative; }
    .nkap-input {
      width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px; padding: 16px 80px 16px 20px; font-size: 18px; font-weight: 700;
      color: #fff; outline: none; box-sizing: border-box;
      &:focus { border-color: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.1); }
      &.full { padding-right: 20px; font-size: 14px; font-weight: 400; }
    }
    .currency { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); color: #64748b; }

    /* Categories */
    .cat-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .cat-chip {
      display: flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 14px; font-size: 13px;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8;
      cursor: pointer; transition: all 0.2s;
      &.active { background: rgba(244,63,94,0.15); border-color: rgba(244,63,94,0.4); color: #fb7185; }
      &.add-cat { border-style: dashed; border-color: rgba(244,63,94,0.3); color: #fb7185; }
    }
    .new-cat-section {
      background: rgba(255,255,255,0.03); margin-left: 20px; margin-right: 20px;
      padding: 16px !important; border-radius: 16px; border: 1px solid rgba(255,255,255,0.08);
    }
    .new-cat-row { display: flex; gap: 8px; }
    .create-cat-btn {
      padding: 10px 20px; border-radius: 14px; font-size: 13px; font-weight: 600;
      background: rgba(244,63,94,0.15); border: 1px solid rgba(244,63,94,0.3); color: #fb7185;
      cursor: pointer; white-space: nowrap;
      &:disabled { opacity: 0.4; }
    }
    .emoji-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .emoji-btn {
      width: 40px; height: 40px; border-radius: 10px; font-size: 20px; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      display: flex; align-items: center; justify-content: center;
      &.active { background: rgba(244,63,94,0.15); border-color: rgba(244,63,94,0.4); }
    }

    .budget-select { display: flex; flex-direction: column; gap: 10px; }
    .budget-option {
      display: flex; align-items: center; gap: 16px; padding: 16px; border-radius: 18px; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); text-align: left;
      transition: all 0.2s;
      &.active { border-color: rgba(74,222,128,0.4); background: rgba(74,222,128,0.08); }
      .bo-icon {
        width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center;
        font-size: 24px;
        &.no-budget { background: rgba(255,255,255,0.05); color: #64748b; }
      }
      .bo-details { flex: 1; }
      .bo-name { font-weight: 700; font-size: 14px; color: #fff; margin-bottom: 4px; }
      .bo-progress-wrap { display: flex; align-items: center; gap: 12px; }
      .bo-progress-bar { flex: 1; height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden; }
      .bo-progress-fill { height: 100%; border-radius: 3px; }
      .bo-info { font-size: 11px; color: #64748b; min-width: 80px; text-align: right; }
    }
    .form-actions { padding: 0 20px 32px; margin-top: 32px; }
    .save-btn { --border-radius: 16px; height: 56px; font-size: 18px; font-weight: 700;
      --background: linear-gradient(135deg, #f43f5e, #e11d48); --box-shadow: 0 8px 24px rgba(244,63,94,0.3);
    }
  `],
})
export class ExpenseFormPage {
  private addExpense = inject(AddExpenseUseCase);
  private updateTx = inject(UpdateTransactionUseCase);
  private manageBudget = inject(ManageBudgetUseCase);
  private categoryRepo = inject(SqliteCategoryRepository);
  private navCtrl = inject(NavController);
  private router = inject(Router);
  private toastCtrl = inject(ToastController);

  type: ExpenseType = 'depense';
  amount = 0;
  purpose = '';
  selectedBudgetId = 0;
  destination = '';
  budgets: Budget[] = [];
  categories: Category[] = [];
  date = new Date().toISOString().split('T')[0];
  isEditMode = false;
  editingTransaction?: any;

  constructor() { addIcons({ chevronBackOutline, chevronDownOutline, addCircleOutline }); }

  async ionViewWillEnter() {
    const state = this.router.getCurrentNavigation()?.extras.state;
    if (state?.['transaction']) {
      this.isEditMode = true;
      this.editingTransaction = state['transaction'];
      this.type = this.editingTransaction.type;
      this.amount = this.editingTransaction.amount;
      this.purpose = this.editingTransaction.purpose;
      this.selectedBudgetId = this.editingTransaction.budgetId || 0;
      this.destination = this.editingTransaction.destination || '';
      this.date = new Date(this.editingTransaction.createdAt).toISOString().split('T')[0];
    }

    [this.budgets, this.categories] = await Promise.all([
      this.manageBudget.getAll(),
      this.categoryRepo.findAll(),
    ]);
  }

  getCategoryColor(id: number): string { return this.categories.find(c => c.id === id)?.color ?? '#94a3b8'; }
  getCategoryName(id: number): string { return this.categories.find(c => c.id === id)?.name ?? 'Inconnu'; }
  getCategoryIcon(id: number): string { return this.categories.find(c => c.id === id)?.icon ?? '📌'; }
  isValid(): boolean { return this.amount > 0 && this.purpose.length > 0; }

  async save() {
    if (!this.isValid()) return;

    if (this.isEditMode && this.editingTransaction) {
      await this.updateTx.execute(this.editingTransaction, {
        type: this.type,
        amount: this.amount,
        purpose: this.purpose,
        budgetId: this.selectedBudgetId || null,
        destination: this.destination || null,
      } as any);
      const toast = await this.toastCtrl.create({ message: '✅ Sortie mise à jour !', duration: 2000, position: 'top', color: 'success' });
      await toast.present();
    } else {
      await this.addExpense.execute({
        type: this.type,
        amount: this.amount,
        purpose: this.purpose,
        budgetId: this.selectedBudgetId || undefined,
        destination: this.destination || undefined,
        createdAt: new Date(this.date).toISOString()
      });
      const toast = await this.toastCtrl.create({ message: '✅ Sortie enregistrée !', duration: 2000, position: 'top', color: 'success' });
      await toast.present();
    }
    this.navCtrl.back();
  }
}
