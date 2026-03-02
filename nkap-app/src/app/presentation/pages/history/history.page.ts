import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
    IonContent, IonHeader, IonToolbar, IonTitle, IonIcon,
    IonSearchbar, IonRefresher, IonRefresherContent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowUpOutline, arrowDownOutline, searchOutline } from 'ionicons/icons';
import { TransactionStore, GroupedTransactions } from '@presentation/stores/transaction.store';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { Transaction, TransactionFilter } from '@domain/entities';

@Component({
    selector: 'app-history',
    standalone: true,
    imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonIcon, IonSearchbar, IonRefresher, IonRefresherContent],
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
        <ion-searchbar [(ngModel)]="searchText" (ionInput)="onSearch()" placeholder="Rechercher..." color="dark" mode="ios" class="nkap-search"></ion-searchbar>
      </div>
      <!-- Filters -->
      <div class="filter-row">
        @for (f of filters; track f.value) {
          <button class="filter-chip" [class.active]="activeFilter === f.value" (click)="setFilter(f.value)">{{ f.label }}</button>
        }
      </div>
      <!-- Grouped Transactions -->
      @for (group of store.grouped(); track group.date) {
        <div class="tx-group">
          <p class="group-label">{{ group.label }}</p>
          @for (tx of group.transactions; track tx.id) {
            <div class="tx-card">
              <div class="tx-left">
                <div class="tx-icon" [class.income]="tx.direction === 'in'" [class.expense]="tx.direction === 'out'">
                  <ion-icon [name]="tx.direction === 'in' ? 'arrow-up-outline' : 'arrow-down-outline'"></ion-icon>
                </div>
                <div>
                  <p class="tx-label">{{ tx.direction === 'in' ? tx.source : tx.purpose }}</p>
                  <p class="tx-type">{{ getTypeLabel(tx) }}</p>
                </div>
              </div>
              <p class="tx-amount" [class.income]="tx.direction === 'in'" [class.expense]="tx.direction === 'out'">
                {{ tx.direction === 'in' ? '+' : '-' }}{{ tx.amount | number:'1.0-0':'fr-FR' }}
              </p>
            </div>
          }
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
      --background: rgba(255,255,255,0.05); --border-radius: 16px;
      --placeholder-color: #475569; --icon-color: #475569; --color: #fff;
    }
    .filter-row { display: flex; gap: 8px; padding: 0 20px 16px; overflow-x: auto; }
    .filter-chip {
      padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: 500; white-space: nowrap; cursor: pointer;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8;
      &.active { background: rgba(74,222,128,0.15); border-color: rgba(74,222,128,0.3); color: #4ade80; }
    }
    .tx-group { padding: 0 20px; }
    .group-label { font-size: 11px; font-weight: 600; color: #64748b; letter-spacing: 1px; text-transform: uppercase; margin: 16px 0 8px; }
    .tx-card {
      display: flex; justify-content: space-between; align-items: center;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      border-radius: 16px; padding: 14px; margin-bottom: 8px;
    }
    .tx-left { display: flex; align-items: center; gap: 12px; }
    .tx-icon {
      width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 18px;
      &.income { background: rgba(16,185,129,0.15); color: #34d399; }
      &.expense { background: rgba(244,63,94,0.15); color: #fb7185; }
    }
    .tx-label { font-weight: 500; font-size: 14px; }
    .tx-type { color: #64748b; font-size: 11px; }
    .tx-amount { font-weight: 700; font-size: 14px;
      &.income { color: #34d399; }
      &.expense { color: #fb7185; }
    }
    .empty-state { text-align: center; padding: 60px 40px; }
    .empty-icon { font-size: 64px; margin-bottom: 16px; }
    .empty-title { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    .empty-desc { color: #64748b; font-size: 14px; }
  `],
})
export class HistoryPage implements OnInit {
    store = inject(TransactionStore);
    private txRepo = inject(SqliteTransactionRepository);
    searchText = '';
    activeFilter: TransactionFilter['type'] = 'all';
    filters = [
        { label: 'Tout', value: 'all' as const },
        { label: 'Entrées', value: 'income' as const },
        { label: 'Sorties', value: 'expense' as const },
        { label: 'Prêts', value: 'pret' as const },
        { label: 'Emprunts', value: 'emprunt' as const },
    ];

    constructor() { addIcons({ arrowUpOutline, arrowDownOutline, searchOutline }); }

    async ngOnInit() { await this.loadData(); }

    async refresh(event: any) { await this.loadData(); event.target.complete(); }

    async setFilter(type: TransactionFilter['type']) {
        this.activeFilter = type;
        await this.loadData();
    }

    async onSearch() { await this.loadData(); }

    private async loadData() {
        const { incomes, expenses } = await this.txRepo.findFiltered({ type: this.activeFilter, search: this.searchText || undefined });
        const transactions: Transaction[] = [
            ...incomes.map(i => ({ direction: 'in' as const, ...i })),
            ...expenses.map(e => ({ direction: 'out' as const, ...e })),
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        this.store.setTransactions(transactions);
    }

    getTypeLabel(tx: Transaction): string {
        if (tx.direction === 'in') return tx.type === 'ravitaillement' ? 'Ravitaillement' : 'Emprunt';
        return tx.type === 'depense' ? 'Dépense' : 'Prêt';
    }
}
