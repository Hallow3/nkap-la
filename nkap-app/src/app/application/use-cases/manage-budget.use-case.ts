// === Use Case: Manage Budget ===
import { Injectable, inject } from '@angular/core';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { AppRefreshService } from '@infra/services/app-refresh.service';
import { CreateBudgetDTO, Budget } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class ManageBudgetUseCase {
    private refreshService = inject(AppRefreshService);

    constructor(private budgetRepo: SqliteBudgetRepository) { }

    async create(dto: CreateBudgetDTO): Promise<Budget> {
        const budget = await this.budgetRepo.create(dto);
        console.log('[NKAP] ManageBudget: created budget id=', budget.id);
        this.refreshService.triggerRefresh();
        return budget;
    }

    async getAll(): Promise<Budget[]> {
        return await this.budgetRepo.findAll();
    }

    async getByPeriod(startDate: string, endDate: string): Promise<Budget[]> {
        return await this.budgetRepo.findByPeriod(startDate, endDate);
    }

    async update(id: number, updates: Partial<Budget>): Promise<void> {
        await this.budgetRepo.update(id, updates);
        this.refreshService.triggerRefresh();
    }

    async delete(id: number): Promise<void> {
        await this.budgetRepo.delete(id);
        console.log('[NKAP] ManageBudget: deleted budget id=', id);
        this.refreshService.triggerRefresh();
    }
}
