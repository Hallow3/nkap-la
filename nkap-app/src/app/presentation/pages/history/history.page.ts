import { Component, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonIcon, IonSearchbar,
  IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
  IonRefresher, IonRefresherContent,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowUpOutline, arrowDownOutline, searchOutline, filterOutline, optionsOutline, trashOutline, pencilOutline } from 'ionicons/icons';
import { TransactionStore, GroupedTransactions } from '@presentation/stores/transaction.store';
import { BalanceStore } from '@presentation/stores/balance.store';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { DeleteTransactionUseCase } from '@app/use-cases';
import { AppRefreshService } from '@infra/services/app-refresh.service';
import { Transaction, TransactionFilter } from '@domain/entities';
import { Router } from '@angular/router';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonIcon, IonSearchbar,
    IonList, IonItem, IonItemSliding, IonItemOptions, IonItemOption,
    IonRefresher, IonRefresherContent,
  ],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar color="none" style="--background: transparent;">
        <ion-title style="color: #fff; font-weight: 700;">Historique</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content [fullscreen]="true" class="history-content">
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <!-- Search -->
      <div class="search-wrap">
        <ion-searchbar [(ngModel)]="searchQuery" (ionInput)="onSearch()" placeholder="Rechercher..." color="dark" mode="ios" class="nkap-search"></ion-searchbar>
      </div>

      <!-- Filters -->
      <div class="filter-row">
        @for (f of filters; track f.value) {
          <button class="filter-chip" [class.active]="activeFilter === f.value" (click)="setFilter(f.value)">
            {{ f.label }}
          </button>
        }
      </div>

      <!-- Grouped Transactions -->
      @for (group of store.grouped(); track group.date) {
        <div class="tx-group">
          <p class="group-label">{{ group.label }}</p>
          <ion-list lines="none" class="nkap-list">
            @for (tx of group.transactions; track tx.id) {
              <ion-item-sliding>
                <ion-item class="nkap-item">
                  <div class="tx-card-content">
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
                      {{ tx.direction === 'in' ? '+' : '-' }}{{ tx.amount | number:'1.0-0':'fr-FR' }} {{ balanceStore.currency() }}
                    </p>
                  </div>
                </ion-item>
                <ion-item-options side="end">
                  <ion-item-option color="primary" (click)="editTransaction(tx)">
                    <ion-icon slot="icon-only" name="pencil-outline"></ion-icon>
                  </ion-item-option>
                  <ion-item-option color="danger" (click)="removeTransaction(tx)">
                    <ion-icon slot="icon-only" name="trash-outline"></ion-icon>
                  </ion-item-option>
                </ion-item-options>
              </ion-item-sliding>
            }
          </ion-list>
        </div>
      }

      @if (store.grouped().length === 0) {
        <div class="empty-state">
          <p class="empty-icon">📋</p>
          <p class="empty-title">Aucune transaction</p>
          <p class="empty-desc">Les transactions apparaîtront ici</p>
        </div>
      }

      <div style="height: 80px;"></div>
    </ion-content>
  `,
  styles: [`
    .history-content { --background: #0f172a; --color: #fff; }
    .search-wrap { padding: 0 20px 8px; }
    .nkap-search {
      --background: rgba(255, 255, 255, 0.05); --border-radius: 16px;
      --placeholder-color: #475569; --icon-color: #475569; --color: #fff;
    }
    .filter-row { display: flex; gap: 8px; padding: 0 20px 16px; overflow-x: auto; }
    .filter-chip {
      padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: 500; white-space: nowrap; cursor: pointer;
      background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.08); color: #94a3b8;
      &.active { background: rgba(74, 222, 128, 0.15); border-color: rgba(74, 222, 128, 0.3); color: #4ade80; }
    }
    .tx-group { padding: 0 20px; }
    .group-label { font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; text-transform: uppercase; margin: 16px 0 8px; }
    .tx-card-content {
      width: 100%; display: flex; justify-content: space-between; align-items: center;
    }
    .tx-left { display: flex; align-items: center; gap: 12px; }
    .tx-icon {
      width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 18px;
      &.income { background: rgba(16, 185, 129, 0.15); color: #34d399; }
      &.expense { background: rgba(244, 63, 94, 0.15); color: #fb7185; }
    }
    .tx-label { font-weight: 500; font-size: 14px; margin: 0; }
    .tx-type { color: #64748b; font-size: 11px; margin: 2px 0 0; }
    .tx-amount {
      font-weight: 700; font-size: 14px; margin: 0;
      &.income { color: #34d399; }
      &.expense { color: #fb7185; }
    }
    .empty-state { text-align: center; padding: 60px 40px; }
    .empty-icon { font-size: 64px; margin-bottom: 16px; }
    .empty-title { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    .empty-desc { color: #64748b; font-size: 14px; }
    .nkap-list { background: transparent; padding: 0; }
    .nkap-item { --background: rgba(255, 255, 255, 0.05); --border-radius: 16px; margin-bottom: 8px; --padding-start: 12px; --padding-end: 12px; border: 1px solid rgba(255, 255, 255, 0.08); }
  `],
})
export class HistoryPage {
  store = inject(TransactionStore);
  balanceStore = inject(BalanceStore);
  private txRepo = inject(SqliteTransactionRepository);
  private deleteTx = inject(DeleteTransactionUseCase);
  private toastCtrl = inject(ToastController);
  private refreshService = inject(AppRefreshService);
  private router = inject(Router);

  searchQuery = '';
  activeFilter: TransactionFilter['type'] = 'all';
  filters = [
    { label: 'Tout', value: 'all' as const },
    { label: 'Entrées', value: 'income' as const },
    { label: 'Sorties', value: 'expense' as const },
    { label: 'Prêts', value: 'pret' as const },
    { label: 'Emprunts', value: 'emprunt' as const },
  ];

  constructor() {
    addIcons({ arrowUpOutline, arrowDownOutline, searchOutline, trashOutline, pencilOutline, filterOutline, optionsOutline });

    // ✅ REACTIVE: auto-reload when any use case triggers a refresh
    effect(() => {
      const counter = this.refreshService.refreshCounter();
      if (counter > 0) {
        console.log('[NKAP] History: refresh signal received');
        this.loadData();
      }
    });
  }

  async ionViewWillEnter() { await this.loadData(); }

  async refresh(event: any) { await this.loadData(); event.target.complete(); }

  async setFilter(type: TransactionFilter['type']) {
    this.activeFilter = type;
    await this.loadData();
  }

  async onSearch() { await this.loadData(); }

  private async loadData() {
    const { incomes, expenses } = await this.txRepo.findFiltered({ type: this.activeFilter, search: this.searchQuery || undefined });
    const transactions: Transaction[] = [
      ...incomes.map(i => ({ direction: 'in' as const, ...i })),
      ...expenses.map(e => ({ direction: 'out' as const, ...e })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    this.store.setTransactions(transactions);
  }

  async removeTransaction(tx: Transaction) {
    try {
      console.log('[NKAP] History: deleting transaction', tx.id, tx.direction, tx.amount);
      await this.deleteTx.execute(tx);
      console.log('[NKAP] History: transaction deleted, reloading...');
      await this.loadData();
      const toast = await this.toastCtrl.create({
        message: '🗑️ Transaction supprimée',
        duration: 2000,
        position: 'top',
        color: 'success',
      });
      await toast.present();
    } catch (err) {
      console.error('[NKAP] History: delete error', err);
      const toast = await this.toastCtrl.create({
        message: '❌ Erreur lors de la suppression',
        duration: 2000,
        position: 'top',
        color: 'danger',
      });
      await toast.present();
    }
  }

  editTransaction(tx: Transaction) {
    const url = tx.direction === 'in' ? '/income/new' : '/expense/new';
    this.router.navigate([url], { state: { transaction: tx } });
  }

  getTransactionTypeLabel(tx: Transaction): string {
    if (tx.direction === 'in') return tx.type === 'ravitaillement' ? 'Ravitaillement' : 'Emprunt';
    return tx.type === 'depense' ? 'Dépense' : 'Prêt';
  }
}
