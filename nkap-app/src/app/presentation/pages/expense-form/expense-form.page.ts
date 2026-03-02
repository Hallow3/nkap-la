import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
    IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
    IonBackButton, IonButtons, IonSelect, IonSelectOption,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronDownOutline } from 'ionicons/icons';
import { AddExpenseUseCase, ManageBudgetUseCase } from '@app/use-cases';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { ExpenseType, Budget, Category, getBudgetProgress } from '@domain/entities';

@Component({
    selector: 'app-expense-form',
    standalone: true,
    imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonBackButton, IonButtons, IonSelect, IonSelectOption],
    template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start"><ion-back-button defaultHref="/dashboard" style="color: #94a3b8;"></ion-back-button></ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;">Nouvelle Sortie</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="form-content">
      <div class="amount-display expense">
        <p class="amount-label">Montant de la sortie</p>
        <div class="amount-value">{{ amount | number:'1.0-0':'fr-FR' }} <span>FCFA</span></div>
      </div>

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

      <div class="form-section">
        <label class="field-label">MONTANT</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="amount" class="nkap-input" placeholder="0">
          <span class="currency">FCFA</span>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">OBJECTIF / MOTIF</label>
        <input type="text" [(ngModel)]="purpose" class="nkap-input full" placeholder="À quoi sert cette sortie ?">
      </div>

      @if (budgets.length > 0) {
        <div class="form-section">
          <label class="field-label">BUDGET CONCERNÉ</label>
          <div class="budget-select">
            @for (b of budgets; track b.id) {
              <button class="budget-option" [class.active]="selectedBudgetId === b.id" (click)="selectedBudgetId = b.id">
                <span>{{ getCategoryIcon(b.categoryId) }}</span>
                <div>
                  <p class="bo-name">{{ getCategoryName(b.categoryId) }}</p>
                  <p class="bo-info">{{ b.spent | number:'1.0-0' }} / {{ b.amount | number:'1.0-0' }} FCFA</p>
                </div>
              </button>
            }
            <button class="budget-option" [class.active]="selectedBudgetId === 0" (click)="selectedBudgetId = 0">
              <span>—</span><div><p class="bo-name">Aucun budget</p></div>
            </button>
          </div>
        </div>
      }

      <div class="form-section">
        <label class="field-label">DESTINATION</label>
        <input type="text" [(ngModel)]="destination" class="nkap-input full" placeholder="Où va cet argent ?">
      </div>

      <div class="form-actions">
        <ion-button expand="block" shape="round" color="danger" (click)="save()" [disabled]="!isValid()" class="save-btn">✓ Enregistrer la sortie</ion-button>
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
    .budget-select { display: flex; flex-direction: column; gap: 8px; }
    .budget-option {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 14px; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); text-align: left;
      &.active { border-color: rgba(74,222,128,0.4); background: rgba(74,222,128,0.08); }
      span { font-size: 20px; }
      .bo-name { font-weight: 600; font-size: 13px; color: #fff; }
      .bo-info { font-size: 11px; color: #64748b; }
    }
    .form-actions { padding: 0 20px 32px; margin-top: 32px; }
    .save-btn { --border-radius: 16px; height: 56px; font-size: 18px; font-weight: 700;
      --background: linear-gradient(135deg, #f43f5e, #e11d48); --box-shadow: 0 8px 24px rgba(244,63,94,0.3);
    }
  `],
})
export class ExpenseFormPage implements OnInit {
    private addExpense = inject(AddExpenseUseCase);
    private manageBudget = inject(ManageBudgetUseCase);
    private categoryRepo = inject(SqliteCategoryRepository);
    private router = inject(Router);

    type: ExpenseType = 'depense';
    amount = 0;
    purpose = '';
    selectedBudgetId = 0;
    destination = '';
    budgets: Budget[] = [];
    categories: Category[] = [];

    constructor() { addIcons({ chevronBackOutline, chevronDownOutline }); }

    async ngOnInit() {
        [this.budgets, this.categories] = await Promise.all([
            this.manageBudget.getAll(),
            this.categoryRepo.findAll(),
        ]);
    }

    getCategoryName(id: number): string { return this.categories.find(c => c.id === id)?.name ?? 'Inconnu'; }
    getCategoryIcon(id: number): string { return this.categories.find(c => c.id === id)?.icon ?? '📌'; }
    isValid(): boolean { return this.amount > 0 && this.purpose.length > 0; }

    async save() {
        if (!this.isValid()) return;
        await this.addExpense.execute({
            type: this.type, amount: this.amount, purpose: this.purpose,
            budgetId: this.selectedBudgetId || undefined,
            destination: this.destination || undefined,
        });
        this.router.navigate(['/dashboard']);
    }
}
