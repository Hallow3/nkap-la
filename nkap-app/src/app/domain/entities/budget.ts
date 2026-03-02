// === Entity: Budget ===

export type BudgetFrequency = 'monthly' | 'weekly' | 'yearly';

export interface Budget {
    id: number;
    categoryId: number;
    amount: number;
    spent: number;
    periodStart: string; // ISO date string
    periodEnd: string;   // ISO date string
    isRecurring: boolean;
    frequency: BudgetFrequency | null;
    createdAt: Date;
}

export interface CreateBudgetDTO {
    categoryId: number;
    amount: number;
    periodStart: string;
    periodEnd: string;
    isRecurring: boolean;
    frequency?: BudgetFrequency;
}

// Computed helpers
export function getBudgetProgress(budget: Budget): number {
    if (budget.amount === 0) return 0;
    return Math.min(100, Math.round((budget.spent / budget.amount) * 100));
}

export function getBudgetRemaining(budget: Budget): number {
    return Math.max(0, budget.amount - budget.spent);
}

export function isBudgetCritical(budget: Budget, thresholdPercent = 80): boolean {
    return getBudgetProgress(budget) >= thresholdPercent;
}
