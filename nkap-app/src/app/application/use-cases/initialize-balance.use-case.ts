// === Use Case: Initialize Balance ===
import { Injectable } from '@angular/core';
import { SqliteBalanceRepository } from '@infra/repositories/sqlite-balance.repository';
import { CreateBalanceDTO, Balance } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class InitializeBalanceUseCase {

    constructor(private balanceRepo: SqliteBalanceRepository) { }

    async execute(dto: CreateBalanceDTO): Promise<Balance> {
        const existing = await this.balanceRepo.get();
        if (existing) {
            await this.balanceRepo.updateCurrentAmount(dto.initialAmount);
            await this.balanceRepo.updateThreshold(dto.criticalThreshold);
            if (dto.userName !== undefined) await this.balanceRepo.updateUserName(dto.userName);
            if (dto.currency !== undefined) await this.balanceRepo.updateCurrency(dto.currency);
            return (await this.balanceRepo.get())!;
        }
        return await this.balanceRepo.initialize(dto);
    }
}
