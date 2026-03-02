import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
    IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon,
    IonCard, IonCardContent, IonBadge, IonFab, IonFabButton,
    IonList, IonItem, IonLabel, IonNote, IonGrid, IonRow, IonCol,
    IonRefresher, IonRefresherContent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
    notificationsOutline, arrowUpOutline, arrowDownOutline,
    walletOutline, downloadOutline, add, chevronForwardOutline,
} from 'ionicons/icons';
import { BalanceStore } from '@presentation/stores/balance.store';
import { BudgetStore, EnrichedBudget } from '@presentation/stores/budget.store';
import { TransactionStore } from '@presentation/stores/transaction.store';
import { GetDashboardUseCase } from '@app/use-cases';
import { Transaction } from '@domain/entities';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [
        CommonModule, RouterLink,
        IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon,
        IonCard, IonCardContent, IonBadge, IonFab, IonFabButton,
        IonList, IonItem, IonLabel, IonNote, IonGrid, IonRow, IonCol,
        IonRefresher, IonRefresherContent,
    ],
    template: `
    <ion-content [fullscreen]="true" class="nkap-content">
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <!-- Header -->
      <div class="header-section">
        <div class="header-top">
          <div>
            <p class="greeting">Bonjour 👋</p>
            <h1 class="username">Jocelin</h1>
          </div>
          <a routerLink="/notifications" class="notif-btn">
            <ion-icon name="notifications-outline"></ion-icon>
            @if (unreadNotifs > 0) {
              <span class="notif-badge"></span>
            }
          </a>
        </div>

        <!-- Balance Card -->
        <div class="balance-card">
          <div class="balance-decor"></div>
          <div class="balance-decor-2"></div>
          <p class="balance-label">Solde actuel</p>
          <h2 class="balance-amount">{{ balanceStore.currentAmount() | number:'1.0-0':'fr-FR' }} FCFA</h2>
          @if (balanceStore.isBelowThreshold()) {
            <span class="threshold-badge danger">🚨 Sous le seuil critique !</span>
          } @else if (balanceStore.isNearThreshold()) {
            <span class="threshold-badge warning">⚠ Proche du seuil: {{ balanceStore.criticalThreshold() | number:'1.0-0':'fr-FR' }} FCFA</span>
          }
          <div class="balance-summary">
            <div class="summary-item">
              <p class="summary-label">Entrées</p>
              <p class="summary-value income">+{{ totalIncome | number:'1.0-0':'fr-FR' }}</p>
            </div>
            <div class="summary-item">
              <p class="summary-label">Sorties</p>
              <p class="summary-value expense">-{{ totalExpense | number:'1.0-0':'fr-FR' }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="section">
        <h3 class="section-title">ACTIONS RAPIDES</h3>
        <div class="quick-actions">
          <a routerLink="/income/new" class="action-btn">
            <div class="action-icon income"><ion-icon name="arrow-up-outline"></ion-icon></div>
            <span>Entrée</span>
          </a>
          <a routerLink="/expense/new" class="action-btn">
            <div class="action-icon expense"><ion-icon name="arrow-down-outline"></ion-icon></div>
            <span>Sortie</span>
          </a>
          <a routerLink="/budgets" class="action-btn">
            <div class="action-icon budget"><ion-icon name="wallet-outline"></ion-icon></div>
            <span>Budgets</span>
          </a>
          <a routerLink="/export" class="action-btn">
            <div class="action-icon export"><ion-icon name="download-outline"></ion-icon></div>
            <span>Export</span>
          </a>
        </div>
      </div>

      <!-- Recent Budgets -->
      @if (activeBudgets.length > 0) {
        <div class="section">
          <div class="section-header">
            <h3 class="section-title">BUDGETS ACTIFS</h3>
            <a routerLink="/budgets" class="see-all">Voir tout →</a>
          </div>
          @for (budget of activeBudgets.slice(0, 3); track budget.id) {
            <div class="budget-card">
              <div class="budget-top">
                <div class="budget-info">
                  <span class="budget-icon" [style.background]="budget.categoryColor + '20'">{{ budget.categoryIcon }}</span>
                  <div>
                    <p class="budget-name">{{ budget.categoryName }}</p>
                    <p class="budget-period">Mars 2026</p>
                  </div>
                </div>
                <p class="budget-amount">{{ budget.spent | number:'1.0-0':'fr-FR' }} <span>/ {{ budget.amount | number:'1.0-0':'fr-FR' }}</span></p>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" [style.width.%]="budget.progress" [style.background]="budget.categoryColor"></div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Recent Transactions -->
      @if (recentTransactions.length > 0) {
        <div class="section last-section">
          <div class="section-header">
            <h3 class="section-title">TRANSACTIONS RÉCENTES</h3>
            <a routerLink="/history" class="see-all">Voir tout →</a>
          </div>
          @for (tx of recentTransactions; track tx.id) {
            <div class="tx-card">
              <div class="tx-left">
                <div class="tx-icon" [class.income]="tx.direction === 'in'" [class.expense]="tx.direction === 'out'">
                  <ion-icon [name]="tx.direction === 'in' ? 'arrow-up-outline' : 'arrow-down-outline'"></ion-icon>
                </div>
                <div>
                  <p class="tx-label">{{ tx.direction === 'in' ? tx.source : tx.purpose }}</p>
                  <p class="tx-type">{{ getTransactionTypeLabel(tx) }}</p>
                </div>
              </div>
              <p class="tx-amount" [class.income]="tx.direction === 'in'" [class.expense]="tx.direction === 'out'">
                {{ tx.direction === 'in' ? '+' : '-' }}{{ tx.amount | number:'1.0-0':'fr-FR' }}
              </p>
            </div>
          }
        </div>
      }

      <!-- FAB -->
      <ion-fab slot="fixed" vertical="bottom" horizontal="center" class="main-fab">
        <ion-fab-button color="success" routerLink="/expense/new">
          <ion-icon name="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  `,
    styleUrl: './dashboard.page.scss',
})
export class DashboardPage implements OnInit {
    balanceStore = inject(BalanceStore);
    budgetStore = inject(BudgetStore);
    transactionStore = inject(TransactionStore);
    private getDashboard = inject(GetDashboardUseCase);

    totalIncome = 0;
    totalExpense = 0;
    activeBudgets: EnrichedBudget[] = [];
    recentTransactions: Transaction[] = [];
    unreadNotifs = 0;

    constructor() {
        addIcons({ notificationsOutline, arrowUpOutline, arrowDownOutline, walletOutline, downloadOutline, add, chevronForwardOutline });
    }

    async ngOnInit() {
        await this.loadDashboard();
    }

    async refresh(event: any) {
        await this.loadDashboard();
        event.target.complete();
    }

    private async loadDashboard() {
        try {
            const data = await this.getDashboard.execute();
            if (data.balance) this.balanceStore.setBalance(data.balance);
            this.totalIncome = data.totalIncome;
            this.totalExpense = data.totalExpense;
            this.activeBudgets = data.activeBudgets as EnrichedBudget[];
            this.recentTransactions = data.recentTransactions;
        } catch (e) {
            console.error('Dashboard load error:', e);
        }
    }

    getTransactionTypeLabel(tx: Transaction): string {
        if (tx.direction === 'in') {
            return tx.type === 'ravitaillement' ? 'Ravitaillement' : 'Emprunt';
        }
        return tx.type === 'depense' ? 'Dépense' : 'Prêt';
    }
}
