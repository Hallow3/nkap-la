// === Budget Store (Angular Signals) ===
import { Injectable, signal, computed } from '@angular/core';
import { Budget, getBudgetProgress, Category } from '@domain/entities';

export interface EnrichedBudget extends Budget {
    categoryName: string;
    categoryIcon: string;
    categoryColor: string;
    progress: number;
}

@Injectable({ providedIn: 'root' })
export class BudgetStore {

    private readonly _budgets = signal<EnrichedBudget[]>([]);
    private readonly _categories = signal<Category[]>([]);
    private readonly _loading = signal(false);

    // Public signals
    readonly budgets = this._budgets.asReadonly();
    readonly categories = this._categories.asReadonly();
    readonly loading = this._loading.asReadonly();

    readonly totalBudget = computed(() =>
        this._budgets().reduce((sum, b) => sum + b.amount, 0)
    );

    readonly totalSpent = computed(() =>
        this._budgets().reduce((sum, b) => sum + b.spent, 0)
    );

    readonly overallProgress = computed(() => {
        const total = this.totalBudget();
        if (total === 0) return 0;
        return Math.round((this.totalSpent() / total) * 100);
    });

    // Mutations
    setBudgets(budgets: Budget[], categories: Category[]): void {
        const catMap = new Map(categories.map(c => [c.id, c]));
        this._budgets.set(budgets.map(b => {
            const cat = catMap.get(b.categoryId);
            return {
                ...b,
                categoryName: cat?.name ?? 'Inconnu',
                categoryIcon: cat?.icon ?? '📌',
                categoryColor: cat?.color ?? '#64748b',
                progress: getBudgetProgress(b),
            };
        }));
        this._categories.set(categories);
    }

    updateBudgetSpent(budgetId: number, spent: number): void {
        this._budgets.update(current => current.map(b => {
            if (b.id === budgetId) {
                const updated = { ...b, spent };
                return { ...updated, progress: getBudgetProgress(updated) };
            }
            return b;
        }));
    }

    setLoading(loading: boolean): void {
        this._loading.set(loading);
    }
}
