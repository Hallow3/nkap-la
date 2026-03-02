// === Use Case: Manage Budget ===
import { Injectable } from '@angular/core';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { CreateBudgetDTO, Budget } from '@domain/entities';

@Injectable({ providedIn: 'root' })
export class ManageBudgetUseCase {

    constructor(private budgetRepo: SqliteBudgetRepository) { }

    async create(dto: CreateBudgetDTO): Promise<Budget> {
        return await this.budgetRepo.create(dto);
    }

    async getAll(): Promise<Budget[]> {
        return await this.budgetRepo.findAll();
    }

    async getByPeriod(startDate: string, endDate: string): Promise<Budget[]> {
        return await this.budgetRepo.findByPeriod(startDate, endDate);
    }

    async update(id: number, updates: Partial<Budget>): Promise<void> {
        await this.budgetRepo.update(id, updates);
    }

    async delete(id: number): Promise<void> {
        await this.budgetRepo.delete(id);
    }
}
