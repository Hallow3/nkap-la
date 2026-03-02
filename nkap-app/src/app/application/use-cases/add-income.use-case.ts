// === Use Case: Add Income ===
import { Injectable } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { NotificationService } from '@infra/services/notification.service';
import { CreateIncomeDTO, Income } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class AddIncomeUseCase {

    constructor(
        private balanceRepo: SqliteBalanceRepository,
        private transactionRepo: SqliteTransactionRepository,
        private notificationService: NotificationService,
    ) { }

    async execute(dto: CreateIncomeDTO): Promise<Income> {
        // 1. Create income record
        const income = await this.transactionRepo.createIncome(dto);

        // 2. Update balance
        const balance = await this.balanceRepo.get();
        if (balance) {
            const newAmount = balance.currentAmount + dto.amount;
            await this.balanceRepo.updateCurrentAmount(newAmount);
        }

        // 3. Notify
        await this.notificationService.notifyTransactionRecorded('income', dto.amount, dto.source);

        return income;
    }
}
