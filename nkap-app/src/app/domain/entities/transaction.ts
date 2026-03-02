// === Unified Transaction Type (for display) ===

import { Income } from './income';
import { Expense } from './expense';

export type Transaction = (
    | ({ direction: 'in' } & Income)
    | ({ direction: 'out' } & Expense)
);

export interface TransactionFilter {
    type?: 'all' | 'income' | 'expense' | 'pret' | 'emprunt';
    startDate?: string;
    endDate?: string;
    search?: string;
}
