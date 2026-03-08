// === Use Case: Delete Transaction ===
import { Injectable, inject } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { AppRefreshService } from '@infra/services/app-refresh.service';
import { Transaction } from '@domain/entities';

import { BalanceStore } from '@presentation/stores/balance.store';
import { TransactionStore } from '@presentation/stores/transaction.store';
import { BudgetStore } from '@presentation/stores/budget.store';

@Injectable({ providedIn: 'root' })
export class DeleteTransactionUseCase {
    private balanceRepo = inject(SqliteBalanceRepository);
    private budgetRepo = inject(SqliteBudgetRepository);
    private transactionRepo = inject(SqliteTransactionRepository);
    private balanceStore = inject(BalanceStore);
    private transactionStore = inject(TransactionStore);
    private budgetStore = inject(BudgetStore);
    private refreshService = inject(AppRefreshService);

    async execute(transaction: Transaction): Promise<void> {
        console.log('[NKAP] DeleteTx: START id=', transaction.id, 'direction=', transaction.direction, 'amount=', transaction.amount);

        // 1. Delete from database FIRST (most likely to fail)
        if (transaction.direction === 'in') {
            await this.transactionRepo.deleteIncome(transaction.id);
        } else {
            await this.transactionRepo.deleteExpense(transaction.id);
        }
        console.log('[NKAP] DeleteTx: DB delete OK');

        // 2. Revert balance
        const balance = await this.balanceRepo.get();
        if (balance) {
            let newAmount = balance.currentAmount;
            if (transaction.direction === 'in') {
                newAmount -= transaction.amount;
            } else {
                newAmount += transaction.amount;
            }
            const finalAmount = Math.max(0, newAmount);
            console.log('[NKAP] DeleteTx: balance', balance.currentAmount, '->', finalAmount);
            await this.balanceRepo.updateCurrentAmount(finalAmount);
            this.balanceStore.updateAmount(finalAmount);
        }

        // 3. Revert budget if linked expense
        if (transaction.direction === 'out' && transaction.budgetId) {
            const budget = await this.budgetRepo.findById(transaction.budgetId);
            if (budget) {
                const newSpent = Math.max(0, budget.spent - transaction.amount);
                await this.budgetRepo.updateSpent(budget.id, newSpent);
                this.budgetStore.updateBudgetSpent(budget.id, newSpent);
            }
        }

        // 4. Update transaction store
        this.transactionStore.removeTransaction(transaction.id);

        // 5. Trigger global refresh
        this.refreshService.triggerRefresh();
        console.log('[NKAP] DeleteTx: DONE');
    }
}
