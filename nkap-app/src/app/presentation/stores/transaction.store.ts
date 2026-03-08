// === Transaction Store (Angular Signals) ===
import { Injectable, signal, computed } from '@angular/core';
import { Transaction, TransactionFilter } from '@domain/entities';

export interface GroupedTransactions {
    label: string;
    date: string;
    transactions: Transaction[];
}

@Injectable({ providedIn: 'root' })
export class TransactionStore {

    private readonly _transactions = signal<Transaction[]>([]);
    private readonly _filter = signal<TransactionFilter>({ type: 'all' });
    private readonly _loading = signal(false);

    // Public signals
    readonly transactions = this._transactions.asReadonly();
    readonly filter = this._filter.asReadonly();
    readonly loading = this._loading.asReadonly();

    readonly grouped = computed<GroupedTransactions[]>(() => {
        const txs = this._transactions();
        const groups = new Map<string, Transaction[]>();

        for (const tx of txs) {
            const date = tx.createdAt.split('T')[0];
            if (!groups.has(date)) groups.set(date, []);
            groups.get(date)!.push(tx);
        }

        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        return Array.from(groups.entries())
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([date, txs]) => ({
                label: date === today ? "Aujourd'hui" : date === yesterday ? 'Hier' : this.formatDate(date),
                date,
                transactions: txs.sort((a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                ),
            }));
    });

    // Mutations
    setTransactions(transactions: Transaction[]): void {
        this._transactions.set(transactions);
    }

    addTransaction(tx: Transaction): void {
        this._transactions.update(current => [tx, ...current]);
    }

    removeTransaction(id: number): void {
        this._transactions.update(current => current.filter(t => t.id !== id));
    }

    setFilter(filter: TransactionFilter): void {
        this._filter.set(filter);
    }

    setLoading(loading: boolean): void {
        this._loading.set(loading);
    }

    private formatDate(iso: string): string {
        const d = new Date(iso);
        const day = d.getDate();
        const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
        return `${day} ${months[d.getMonth()]}`;
    }
}
