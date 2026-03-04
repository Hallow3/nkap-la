// === Entity: Expense (Sortie) ===

export type ExpenseType = 'depense' | 'pret';

export interface Expense {
    id: number;
    type: ExpenseType;
    amount: number;
    purpose: string;
    categoryId: number | null;
    budgetId: number | null;
    destination: string | null;
    note: string | null;
    createdAt: string; // ISO datetime
}

export interface CreateExpenseDTO {
    type: ExpenseType;
    amount: number;
    purpose: string;
    categoryId?: number;
    budgetId?: number;
    destination?: string;
    note?: string;
    createdAt?: string;
}
