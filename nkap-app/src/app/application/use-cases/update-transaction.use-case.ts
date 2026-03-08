import { Injectable, inject } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { Transaction, Income, Expense } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class UpdateTransactionUseCase {
    private balanceRepo = inject(SqliteBalanceRepository);
    private budgetRepo = inject(SqliteBudgetRepository);
    private transactionRepo = inject(SqliteTransactionRepository);

    async execute(oldTx: Transaction, newTx: Partial<Transaction>): Promise<void> {
        // 1. Revert old transaction impact
        await this.revertImpact(oldTx);

        // 2. Apply new transaction impact
        const updatedTx = { ...oldTx, ...newTx };
        await this.applyImpact(updatedTx as any);

        // 3. Update in database
        if (updatedTx.direction === 'in') {
            const incomeTx = updatedTx as any as Income;
            await this.transactionRepo.updateIncome(incomeTx);
        } else {
            const expenseTx = updatedTx as any as Expense;
            await this.transactionRepo.updateExpense(expenseTx);
        }
    }

    private async revertImpact(tx: Transaction) {
        const balance = await this.balanceRepo.get();
        if (balance) {
            if (tx.direction === 'in') {
                await this.balanceRepo.updateCurrentAmount(Math.max(0, balance.currentAmount - tx.amount));
            } else {
                await this.balanceRepo.updateCurrentAmount(balance.currentAmount + tx.amount);
                if (tx.budgetId) {
                    const budget = await this.budgetRepo.findById(tx.budgetId);
                    if (budget) {
                        await this.budgetRepo.updateSpent(tx.budgetId, Math.max(0, budget.spent - tx.amount));
                    }
                }
            }
        }
    }

    private async applyImpact(tx: Transaction) {
        const balance = await this.balanceRepo.get();
        if (balance) {
            if (tx.direction === 'in') {
                await this.balanceRepo.updateCurrentAmount(balance.currentAmount + tx.amount);
            } else {
                await this.balanceRepo.updateCurrentAmount(Math.max(0, balance.currentAmount - tx.amount));
                if (tx.budgetId) {
                    const budget = await this.budgetRepo.findById(tx.budgetId);
                    if (budget) {
                        await this.budgetRepo.updateSpent(tx.budgetId, budget.spent + tx.amount);
                    }
                }
            }
        }
    }
}
