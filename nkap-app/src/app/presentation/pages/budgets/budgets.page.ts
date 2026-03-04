import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon,
  IonFab, IonFabButton, IonBadge,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import { BudgetStore, EnrichedBudget } from '@presentation/stores/budget.store';
import { ManageBudgetUseCase } from '@app/use-cases';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';

@Component({
  selector: 'app-budgets',
  standalone: true,
  imports: [CommonModule, RouterLink, IonContent, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonFab, IonFabButton, IonBadge],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-title style="color: #fff; font-weight: 700;">Mes Budgets</ion-title>
        <ion-button slot="end" fill="clear" routerLink="/budgets/new">
          <ion-icon name="add" style="color: #4ade80; font-size: 24px;"></ion-icon>
        </ion-button>
      </ion-toolbar>
    </ion-header>
    <ion-content [fullscreen]="true" class="budgets-content">
      <!-- Summary -->
      <div class="summary-card">
        <div class="summary-row">
          <div>
            <p class="sum-label">BUDGET TOTAL</p>
            <p class="sum-value">{{ store.totalBudget() | number:'1.0-0':'fr-FR' }} <span>FCFA</span></p>
          </div>
          <div style="text-align: right;">
            <p class="sum-label">DÉPENSÉ</p>
            <p class="sum-value expense">{{ store.totalSpent() | number:'1.0-0':'fr-FR' }}</p>
          </div>
        </div>
        <div class="progress-bar lg">
          <div class="progress-fill" [style.width.%]="store.overallProgress()"></div>
        </div>
        <p class="sum-hint">{{ store.overallProgress() }}% utilisé • {{ (store.totalBudget() - store.totalSpent()) | number:'1.0-0':'fr-FR' }} FCFA restant</p>
      </div>

      <!-- Budget Cards -->
      @for (budget of store.budgets(); track budget.id) {
        <div class="budget-item">
          <div class="budget-top">
            <div class="budget-info">
              <div class="budget-icon" [style.background]="budget.categoryColor + '15'">{{ budget.categoryIcon }}</div>
              <div>
                <p class="budget-name">{{ budget.categoryName }}</p>
                <p class="budget-meta">{{ budget.isRecurring ? 'Récurrent • ' + (budget.frequency === 'monthly' ? 'Mensuel' : budget.frequency === 'weekly' ? 'Hebdo' : 'Annuel') : 'Ponctuel' }}</p>
              </div>
            </div>
            <span class="budget-badge" [style.background]="budget.categoryColor + '15'" [style.color]="budget.categoryColor">{{ budget.progress }}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" [style.width.%]="budget.progress" [style.background]="budget.categoryColor"></div>
          </div>
          <div class="budget-bottom">
            <span>{{ budget.spent | number:'1.0-0':'fr-FR' }} dépensé</span>
            <span class="budget-total">{{ budget.amount | number:'1.0-0':'fr-FR' }} FCFA</span>
          </div>
        </div>
      }

      @if (store.budgets().length === 0) {
        <div class="empty-state">
          <p class="empty-icon">📊</p>
          <p class="empty-title">Aucun budget</p>
          <p class="empty-desc">Créez votre premier budget pour suivre vos dépenses</p>
          <ion-button shape="round" color="success" routerLink="/budgets/new">Créer un budget</ion-button>
        </div>
      }

      <div style="height: 80px;"></div>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end" style="margin-bottom: 16px;">
        <ion-fab-button color="success" routerLink="/budgets/new">
          <ion-icon name="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  `,
  styles: [`
    .budgets-content { --background: #0f172a; --color: #fff; }
    .summary-card {
      margin: 16px 20px; padding: 20px; border-radius: 20px;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(20px);
    }
    .summary-row { display: flex; justify-content: space-between; align-items: flex-start; }
    .sum-label { font-size: 10px; font-weight: 600; color: #64748b; letter-spacing: 1px; }
    .sum-value { font-size: 24px; font-weight: 800; margin-top: 4px; span { font-size: 14px; color: #64748b; font-weight: 400; } }
    .sum-value.expense { color: #fb7185; }
    .sum-hint { color: #64748b; font-size: 12px; text-align: right; margin-top: 8px; }
    .progress-bar {
      width: 100%; height: 8px; background: #1e293b; border-radius: 99px; overflow: hidden; margin-top: 16px;
      &.lg { height: 12px; }
      .progress-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #4ade80, #fbbf24); transition: width 0.5s; }
    }
    .budget-item {
      margin: 0 20px 12px; padding: 16px; border-radius: 20px;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(20px);
    }
    .budget-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
    .budget-info { display: flex; align-items: center; gap: 12px; }
    .budget-icon { width: 48px; height: 48px; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 24px; }
    .budget-name { font-weight: 700; font-size: 15px; }
    .budget-meta { color: #64748b; font-size: 11px; margin-top: 2px; }
    .budget-badge { padding: 4px 10px; border-radius: 8px; font-size: 12px; font-weight: 600; }
    .budget-bottom { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; color: #64748b; }
    .budget-total { font-weight: 600; color: #fff; }
    .empty-state { text-align: center; padding: 60px 40px; }
    .empty-icon { font-size: 64px; margin-bottom: 16px; }
    .empty-title { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    .empty-desc { color: #64748b; font-size: 14px; margin-bottom: 24px; }
  `],
})
export class BudgetsPage {
  store = inject(BudgetStore);
  private manageBudget = inject(ManageBudgetUseCase);
  private categoryRepo = inject(SqliteCategoryRepository);

  constructor() { addIcons({ add }); }

  async ionViewWillEnter() {
    this.store.setLoading(true);
    try {
      const [budgets, categories] = await Promise.all([
        this.manageBudget.getAll(),
        this.categoryRepo.findAll(),
      ]);
      console.log('[NKAP] Budgets loaded:', budgets.length, 'Categories:', categories.length);
      this.store.setBudgets(budgets, categories);
    } catch (err) {
      console.error('[NKAP] Budget load error:', err);
    }
    this.store.setLoading(false);
  }
}
