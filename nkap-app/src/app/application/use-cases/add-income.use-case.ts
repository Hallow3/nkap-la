// === Use Case: Add Income ===
import { Injectable, inject } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { NotificationService } from '@infra/services/notification.service';
import { AppRefreshService } from '@infra/services/app-refresh.service';
import { CreateIncomeDTO, Income } from '@domain/entities';

import { BalanceStore } from '@presentation/stores/balance.store';
import { TransactionStore } from '@presentation/stores/transaction.store';

@Injectable({ providedIn: 'root' })
export class AddIncomeUseCase {
    private balanceStore = inject(BalanceStore);
    private transactionStore = inject(TransactionStore);
    private refreshService = inject(AppRefreshService);

    constructor(
        private balanceRepo: SqliteBalanceRepository,
        private transactionRepo: SqliteTransactionRepository,
        private notificationService: NotificationService,
    ) { }

    async execute(dto: CreateIncomeDTO): Promise<Income> {
        console.log('[NKAP] AddIncome: START', dto.type, dto.amount, dto.source);

        // 1. Create income record
        const income = await this.transactionRepo.createIncome(dto);
        console.log('[NKAP] AddIncome: created id=', income.id);

        // 2. Update balance
        const balance = await this.balanceRepo.get();
        if (balance) {
            const newAmount = balance.currentAmount + dto.amount;
            console.log('[NKAP] AddIncome: balance', balance.currentAmount, '->', newAmount);
            await this.balanceRepo.updateCurrentAmount(newAmount);
            this.balanceStore.updateAmount(newAmount);
        }

        // 3. Update transaction store
        this.transactionStore.addTransaction({ direction: 'in', ...income });

        // 4. Trigger global refresh so all pages reload
        this.refreshService.triggerRefresh();

        // 5. Notify (non-blocking)
        try {
            await this.notificationService.notifyTransactionRecorded('income', dto.amount, dto.source);
        } catch (err) {
            console.warn('[NKAP] AddIncome: notification failed', err);
        }

        console.log('[NKAP] AddIncome: DONE');
        return income;
    }
}
