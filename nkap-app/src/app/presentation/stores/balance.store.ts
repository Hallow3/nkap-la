// === Balance Store (Angular Signals) ===
import { Injectable, signal, computed } from '@angular/core';
import { Balance } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class BalanceStore {

    private readonly _balance = signal<Balance | null>(null);
    private readonly _loading = signal(false);

    // Public signals
    readonly balance = this._balance.asReadonly();
    readonly loading = this._loading.asReadonly();

    readonly currentAmount = computed(() => this._balance()?.currentAmount ?? 0);
    readonly criticalThreshold = computed(() => this._balance()?.criticalThreshold ?? 0);
    readonly userName = computed(() => this._balance()?.userName ?? 'Utilisateur');
    readonly currency = computed(() => this._balance()?.currency ?? 'FCFA');
    readonly isInitialized = computed(() => this._balance() !== null);

    readonly isNearThreshold = computed(() => {
        const b = this._balance();
        if (!b) return false;
        return b.currentAmount <= b.criticalThreshold * 1.2; // Within 20% of threshold
    });

    readonly isBelowThreshold = computed(() => {
        const b = this._balance();
        if (!b) return false;
        return b.currentAmount <= b.criticalThreshold;
    });

    // Mutations
    setBalance(balance: Balance | null): void {
        this._balance.set(balance);
    }

    setLoading(loading: boolean): void {
        this._loading.set(loading);
    }

    updateAmount(amount: number): void {
        const current = this._balance();
        if (current) {
            this._balance.set({ ...current, currentAmount: amount, updatedAt: new Date() });
        }
    }
}
