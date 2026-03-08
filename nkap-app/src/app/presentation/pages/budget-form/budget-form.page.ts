import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  IonBackButton, IonButtons, IonToggle, NavController, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBackOutline, addCircleOutline } from 'ionicons/icons';
import { ManageBudgetUseCase } from '@app/use-cases';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { Category, BudgetFrequency } from '@domain/entities';

@Component({
  selector: 'app-budget-form',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonBackButton, IonButtons, IonToggle],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-buttons slot="start"><ion-back-button defaultHref="/budgets" style="color: #94a3b8;"></ion-back-button></ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;">Nouveau Budget</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="form-content">
      <div class="form-section">
        <label class="field-label">CATÉGORIE</label>
        <div class="cat-grid">
          @for (cat of categories; track cat.id) {
            <button class="cat-chip" [class.active]="selectedCategoryId === cat.id" (click)="selectedCategoryId = cat.id">
              <span>{{ cat.icon }}</span>{{ cat.name }}
            </button>
          }
          <button class="cat-chip add-cat" (click)="showAddCategory = true">
            <ion-icon name="add-circle-outline"></ion-icon> Autre
          </button>
        </div>
      </div>

      <!-- Nouvelle catégorie (inline) -->
      @if (showAddCategory) {
        <div class="form-section new-cat-section">
          <label class="field-label">NOUVELLE CATÉGORIE</label>
          <div class="new-cat-row">
            <input type="text" [(ngModel)]="newCatName" class="nkap-input small" placeholder="Nom de la catégorie">
            <button class="create-cat-btn" (click)="createCategory()" [disabled]="!newCatName.trim()">Créer</button>
          </div>
          <div class="emoji-row">
            @for (e of emojiChoices; track e) {
              <button class="emoji-btn" [class.active]="newCatIcon === e" (click)="newCatIcon = e">{{ e }}</button>
            }
          </div>
        </div>
      }

      <div class="form-section">
        <label class="field-label">MONTANT DU BUDGET</label>
        <div class="input-wrap">
          <input type="number" [(ngModel)]="amount" class="nkap-input center" placeholder="0">
          <span class="currency">FCFA</span>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">PÉRIODE</label>
        <div class="date-row">
          <div class="date-field">
            <p class="date-label">Date début</p>
            <input type="date" [(ngModel)]="periodStart" class="nkap-input small">
          </div>
          <div class="date-field">
            <p class="date-label">Date fin</p>
            <input type="date" [(ngModel)]="periodEnd" class="nkap-input small">
          </div>
        </div>
      </div>

      <div class="form-section">
        <label class="field-label">RÉCURRENCE</label>
        <div class="toggle-card">
          <div class="toggle-info">
            <span class="toggle-icon">🔄</span>
            <div>
              <p class="toggle-title">Budget récurrent</p>
              <p class="toggle-desc">Se renouvelle automatiquement</p>
            </div>
          </div>
          <ion-toggle [(ngModel)]="isRecurring" color="success"></ion-toggle>
        </div>
        @if (isRecurring) {
          <div class="freq-row">
            <button class="freq-btn" [class.active]="frequency === 'monthly'" (click)="frequency = 'monthly'">Mensuel</button>
            <button class="freq-btn" [class.active]="frequency === 'weekly'" (click)="frequency = 'weekly'">Hebdo</button>
            <button class="freq-btn" [class.active]="frequency === 'yearly'" (click)="frequency = 'yearly'">Annuel</button>
          </div>
        }
      </div>

      <div class="form-actions">
        <ion-button expand="block" shape="round" color="success" (click)="save()" [disabled]="!isValid()" class="save-btn">Créer le budget</ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .form-content { --background: #0f172a; --color: #fff; }
    .form-section { padding: 0 20px; margin-bottom: 24px; }
    .field-label { display: block; font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; margin-bottom: 12px; }
    .cat-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .cat-chip {
      display: flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 14px; font-size: 13px;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8;
      cursor: pointer; transition: all 0.2s;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.4); color: #4ade80; }
      &.add-cat { border-style: dashed; border-color: rgba(74,222,128,0.3); color: #4ade80; }
    }
    .new-cat-section {
      background: rgba(255,255,255,0.03); margin-left: 20px; margin-right: 20px;
      padding: 16px !important; border-radius: 16px; border: 1px solid rgba(255,255,255,0.08);
    }
    .new-cat-row { display: flex; gap: 8px; }
    .create-cat-btn {
      padding: 10px 20px; border-radius: 14px; font-size: 13px; font-weight: 600;
      background: rgba(74,222,128,0.15); border: 1px solid rgba(74,222,128,0.3); color: #4ade80;
      cursor: pointer; white-space: nowrap;
      &:disabled { opacity: 0.4; }
    }
    .emoji-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .emoji-btn {
      width: 40px; height: 40px; border-radius: 10px; font-size: 20px; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      display: flex; align-items: center; justify-content: center;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.4); }
    }
    .input-wrap { position: relative; }
    .nkap-input {
      width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px; padding: 16px 80px 16px 20px; font-size: 18px; font-weight: 700;
      color: #fff; outline: none; transition: all 0.3s;
      &:focus { border-color: #4ade80; box-shadow: 0 0 0 3px rgba(74,222,128,0.1); }
      &.center { text-align: center; font-size: 24px; }
      &.small { font-size: 14px; font-weight: 500; padding: 14px 16px; }
    }
    .currency { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); color: #64748b; }
    .date-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .date-label { font-size: 12px; color: #64748b; margin-bottom: 6px; }
    input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }
    .toggle-card {
      display: flex; justify-content: space-between; align-items: center; padding: 16px;
      border-radius: 16px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
    }
    .toggle-info { display: flex; align-items: center; gap: 12px; }
    .toggle-icon { font-size: 24px; }
    .toggle-title { font-weight: 600; font-size: 14px; }
    .toggle-desc { color: #64748b; font-size: 11px; }
    .freq-row { display: flex; gap: 8px; margin-top: 12px; }
    .freq-btn {
      flex: 1; padding: 10px; border-radius: 12px; font-size: 13px; font-weight: 500; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.3); color: #4ade80; font-weight: 600; }
    }
    .form-actions { padding: 0 20px; margin-top: 32px; padding-bottom: 32px; }
    .save-btn { --border-radius: 16px; height: 56px; font-size: 18px; font-weight: 700;
      --background: linear-gradient(135deg, #22c55e, #16a34a); --box-shadow: 0 8px 24px rgba(34,197,94,0.3);
    }
  `],
})
export class BudgetFormPage {
  private manageBudget = inject(ManageBudgetUseCase);
  private categoryRepo = inject(SqliteCategoryRepository);
  private navCtrl = inject(NavController);
  private toastCtrl = inject(ToastController);

  categories: Category[] = [];
  selectedCategoryId = 0;
  amount = 0;
  periodStart = '';
  periodEnd = '';
  isRecurring = false;
  frequency: BudgetFrequency = 'monthly';

  // New category
  showAddCategory = false;
  newCatName = '';
  newCatIcon = '📌';
  emojiChoices = ['🍽', '🚌', '🏥', '🎮', '📱', '🏠', '📚', '👔', '⚽', '🎵', '🛒', '💊', '✈️', '🎁', '📌'];

  constructor() {
    addIcons({ chevronBackOutline, addCircleOutline });
    const now = new Date();
    this.periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    this.periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
  }

  async ionViewWillEnter() {
    this.categories = await this.categoryRepo.findAll();
    if (this.categories.length > 0 && this.selectedCategoryId === 0) {
      this.selectedCategoryId = this.categories[0].id;
    }
  }

  async createCategory() {
    if (!this.newCatName.trim()) return;
    const colors = ['#f97316', '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#6366f1'];
    const color = colors[this.categories.length % colors.length];
    const newCat = await this.categoryRepo.create({ name: this.newCatName.trim(), icon: this.newCatIcon, color });
    this.categories = [...this.categories, newCat];
    this.selectedCategoryId = newCat.id;
    this.showAddCategory = false;
    this.newCatName = '';
  }

  isValid(): boolean {
    return this.selectedCategoryId > 0 && this.amount > 0 && !!this.periodStart && !!this.periodEnd;
  }

  async save() {
    if (!this.isValid()) return;
    console.log('[NKAP] Creating budget:', { categoryId: this.selectedCategoryId, amount: this.amount });
    await this.manageBudget.create({
      categoryId: this.selectedCategoryId,
      amount: this.amount,
      periodStart: this.periodStart,
      periodEnd: this.periodEnd,
      isRecurring: this.isRecurring,
      frequency: this.isRecurring ? this.frequency : undefined,
    });
    const toast = await this.toastCtrl.create({ message: '✅ Budget créé !', duration: 2000, position: 'top', color: 'success' });
    await toast.present();
    this.navCtrl.back();
  }
}
