// === Use Case: Get Dashboard ===
import { Injectable } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { Balance, Budget, Income, Expense, Category, Transaction } from '@domain/entities';

export interface DashboardData {
    balance: Balance | null;
    totalIncome: number;
    totalExpense: number;
    activeBudgets: (Budget & { categoryName: string; categoryIcon: string; categoryColor: string })[];
    recentTransactions: Transaction[];
}

@Injectable({ providedIn: 'root' })
export class GetDashboardUseCase {

    constructor(
        private balanceRepo: SqliteBalanceRepository,
        private budgetRepo: SqliteBudgetRepository,
        private transactionRepo: SqliteTransactionRepository,
        private categoryRepo: SqliteCategoryRepository,
    ) { }

    async execute(): Promise<DashboardData> {
        const balance = await this.balanceRepo.get();
        const categories = await this.categoryRepo.findAll();
        const categoryMap = new Map(categories.map(c => [c.id, c]));

        // Current month range
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

        // Get month data
        const { incomes, expenses } = await this.transactionRepo.findByDateRange(monthStart, monthEnd);
        const budgets = await this.budgetRepo.findAll();

        // Calculate totals
        const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
        const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

        // Enrich budgets with category info
        const activeBudgets = budgets.map(b => {
            const cat = categoryMap.get(b.categoryId);
            return {
                ...b,
                categoryName: cat?.name ?? 'Inconnu',
                categoryIcon: cat?.icon ?? '📌',
                categoryColor: cat?.color ?? '#64748b',
            };
        });

        // Build recent transactions (last 5)
        const allTransactions: Transaction[] = [
            ...incomes.map(i => ({ direction: 'in' as const, ...i })),
            ...expenses.map(e => ({ direction: 'out' as const, ...e })),
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5);

        return {
            balance,
            totalIncome,
            totalExpense,
            activeBudgets,
            recentTransactions: allTransactions,
        };
    }
}
