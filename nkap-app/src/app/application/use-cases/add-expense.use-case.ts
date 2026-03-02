// === Use Case: Add Expense ===
import { Injectable } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { NotificationService } from '@infra/services/notification.service';
import { CreateExpenseDTO, Expense, isBudgetCritical } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class AddExpenseUseCase {

    constructor(
        private balanceRepo: SqliteBalanceRepository,
        private budgetRepo: SqliteBudgetRepository,
        private transactionRepo: SqliteTransactionRepository,
        private categoryRepo: SqliteCategoryRepository,
        private notificationService: NotificationService,
    ) { }

    async execute(dto: CreateExpenseDTO): Promise<Expense> {
        // 1. Create expense record
        const expense = await this.transactionRepo.createExpense(dto);

        // 2. Update balance
        const balance = await this.balanceRepo.get();
        if (balance) {
            const newAmount = balance.currentAmount - dto.amount;
            await this.balanceRepo.updateCurrentAmount(Math.max(0, newAmount));

            // 3. Check critical threshold
            if (newAmount <= balance.criticalThreshold) {
                await this.notificationService.notifyCriticalThreshold(newAmount, balance.criticalThreshold);
            }
        }

        // 4. Update budget spent if linked
        if (dto.budgetId) {
            const budget = await this.budgetRepo.findById(dto.budgetId);
            if (budget) {
                const newSpent = budget.spent + dto.amount;
                await this.budgetRepo.updateSpent(budget.id, newSpent);

                // 5. Check budget threshold
                const updatedBudget = { ...budget, spent: newSpent };
                if (isBudgetCritical(updatedBudget)) {
                    const category = await this.categoryRepo.findById(budget.categoryId);
                    await this.notificationService.notifyBudgetAlert(
                        category?.name ?? 'Inconnu',
                        newSpent,
                        budget.amount
                    );
                }
            }
        }

        // 6. Notify transaction
        await this.notificationService.notifyTransactionRecorded('expense', dto.amount, dto.purpose);

        return expense;
    }
}
