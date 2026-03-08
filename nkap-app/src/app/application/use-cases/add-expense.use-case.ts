// === Use Case: Add Expense ===
import { Injectable, inject } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { NotificationService } from '@infra/services/notification.service';
import { AppRefreshService } from '@infra/services/app-refresh.service';
import { CreateExpenseDTO, Expense, isBudgetCritical } from '@domain/entities';

import { BalanceStore } from '@presentation/stores/balance.store';
import { TransactionStore } from '@presentation/stores/transaction.store';
import { BudgetStore } from '@presentation/stores/budget.store';

@Injectable({ providedIn: 'root' })
export class AddExpenseUseCase {
    private balanceStore = inject(BalanceStore);
    private transactionStore = inject(TransactionStore);
    private budgetStore = inject(BudgetStore);
    private refreshService = inject(AppRefreshService);

    constructor(
        private balanceRepo: SqliteBalanceRepository,
        private budgetRepo: SqliteBudgetRepository,
        private transactionRepo: SqliteTransactionRepository,
        private categoryRepo: SqliteCategoryRepository,
        private notificationService: NotificationService,
    ) { }

    async execute(dto: CreateExpenseDTO): Promise<Expense> {
        console.log('[NKAP] AddExpense: START', dto.type, dto.amount, dto.purpose);

        // 1. Create expense record
        const expense = await this.transactionRepo.createExpense(dto);
        console.log('[NKAP] AddExpense: created id=', expense.id);

        // 2. Update balance
        const balance = await this.balanceRepo.get();
        if (balance) {
            const newAmount = Math.max(0, balance.currentAmount - dto.amount);
            console.log('[NKAP] AddExpense: balance', balance.currentAmount, '->', newAmount);
            await this.balanceRepo.updateCurrentAmount(newAmount);
            this.balanceStore.updateAmount(newAmount);

            // 3. Check critical threshold
            if (newAmount <= balance.criticalThreshold) {
                try {
                    await this.notificationService.notifyCriticalThreshold(newAmount, balance.criticalThreshold);
                } catch (err) {
                    console.warn('[NKAP] AddExpense: critical threshold notification failed', err);
                }
            }
        }

        // 4. Update budget spent if linked
        if (dto.budgetId) {
            const budget = await this.budgetRepo.findById(dto.budgetId);
            if (budget) {
                const newSpent = budget.spent + dto.amount;
                await this.budgetRepo.updateSpent(budget.id, newSpent);
                this.budgetStore.updateBudgetSpent(budget.id, newSpent);

                const updatedBudget = { ...budget, spent: newSpent };
                if (isBudgetCritical(updatedBudget)) {
                    const category = await this.categoryRepo.findById(budget.categoryId);
                    try {
                        await this.notificationService.notifyBudgetAlert(
                            category?.name ?? 'Inconnu', newSpent, budget.amount
                        );
                    } catch (err) {
                        console.warn('[NKAP] AddExpense: budget alert failed', err);
                    }
                }
            }
        }

        // 5. Update transaction store
        this.transactionStore.addTransaction({ direction: 'out', ...expense });

        // 6. Trigger global refresh so all pages reload
        this.refreshService.triggerRefresh();

        // 7. Notify (non-blocking)
        try {
            await this.notificationService.notifyTransactionRecorded('expense', dto.amount, dto.purpose);
        } catch (err) {
            console.warn('[NKAP] AddExpense: notification failed', err);
        }

        console.log('[NKAP] AddExpense: DONE');
        return expense;
    }
}
