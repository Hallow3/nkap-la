import { Component, inject, effect } from '@angular/core';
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
import { AppRefreshService } from '@infra/services/app-refresh.service';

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
        <div class="summary-header">
          <p class="sum-label">RESTE À DÉPENSER TOTAL</p>
          <p class="sum-main-value">{{ (store.totalBudget() - store.totalSpent()) | number:'1.0-0':'fr-FR' }} <span>FCFA</span></p>
        </div>
        
        <div class="summary-details">
          <div class="detail-item">
            <span class="dot budget"></span>
            <span class="det-label">Prévu:</span>
            <span class="det-value">{{ store.totalBudget() | number:'1.0-0':'fr-FR' }}</span>
          </div>
          <div class="detail-item">
            <span class="dot spent"></span>
            <span class="det-label">Dépensé:</span>
            <span class="det-value">{{ store.totalSpent() | number:'1.0-0':'fr-FR' }}</span>
          </div>
        </div>

        <div class="progress-container">
          <div class="progress-bar lg">
            <div class="progress-fill" [style.width.%]="store.overallProgress()"
                 [style.background]="store.overallProgress() > 90 ? '#ef4444' : store.overallProgress() > 70 ? '#f59e0b' : 'linear-gradient(90deg, #4ade80, #22c55e)'">
            </div>
          </div>
          <div class="progress-labels">
            <span>{{ store.overallProgress() }}% consommé</span>
            <span>{{ (store.totalBudget() - store.totalSpent()) > 0 ? 'Sur la bonne voie' : 'Hors budget' }}</span>
          </div>
        </div>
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
      margin: 16px 20px; padding: 24px; border-radius: 24px;
      background: linear-gradient(145deg, rgba(30, 41, 59, 0.7), rgba(15, 23, 42, 0.8));
      border: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(20px);
      box-shadow: 0 12px 32px rgba(0,0,0,0.2);
    }
    .summary-header { text-align: center; margin-bottom: 20px; }
    .sum-main-value { font-size: 32px; font-weight: 800; margin-top: 8px; color: #fff;
      span { font-size: 16px; color: #64748b; font-weight: 400; }
    }
    .summary-details { display: flex; justify-content: center; gap: 24px; margin-bottom: 24px; }
    .detail-item { display: flex; align-items: center; gap: 6px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; }
    .dot.budget { background: #64748b; }
    .dot.spent { background: #fb7185; }
    .det-label { font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase; }
    .det-value { font-size: 13px; font-weight: 700; color: #e2e8f0; }
    
    .progress-container { margin-top: 16px; }
    .progress-labels { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; color: #94a3b8; font-weight: 500; }
    .progress-bar {
      width: 100%; height: 8px; background: rgba(255,255,255,0.05); border-radius: 99px; overflow: hidden;
      &.lg { height: 10px; }
      .progress-fill { height: 100%; border-radius: 99px; background: #4ade80; transition: width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1); }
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
  private refreshService = inject(AppRefreshService);

  constructor() {
    addIcons({ add });

    // ✅ REACTIVE: auto-reload when any use case triggers a refresh
    effect(() => {
      const counter = this.refreshService.refreshCounter();
      if (counter > 0) {
        console.log('[NKAP] Budgets: refresh signal received');
        this.loadBudgets();
      }
    });
  }

  async ionViewWillEnter() {
    await this.loadBudgets();
  }

  private async loadBudgets() {
    this.store.setLoading(true);
    try {
      const [budgets, categories] = await Promise.all([
        this.manageBudget.getAll(),
        this.categoryRepo.findAll(),
      ]);
      this.store.setBudgets(budgets, categories);
    } catch (err) {
      console.error('[NKAP] Budget load error:', err);
    }
    this.store.setLoading(false);
  }
}
