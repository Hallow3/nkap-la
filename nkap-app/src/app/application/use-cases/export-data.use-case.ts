// === Use Case: Export Data ===
import { Injectable } from '@angular/core';
import { SqliteTransactionRepository } from '@infra/repositories/sqlite-transaction.repository';
import { SqliteBudgetRepository } from '@infra/repositories/sqlite-budget.repository';
import { SqliteCategoryRepository } from '@infra/repositories/sqlite-category.repository';
import { ExportService, ExportOptions } from '@infra/services/export.service';

@Injectable({ providedIn: 'root' })
export class ExportDataUseCase {

    constructor(
        private transactionRepo: SqliteTransactionRepository,
        private budgetRepo: SqliteBudgetRepository,
        private categoryRepo: SqliteCategoryRepository,
        private exportService: ExportService,
    ) { }

    async execute(options: ExportOptions): Promise<string> {
        const { incomes, expenses } = await this.transactionRepo.findByDateRange(options.startDate, options.endDate);
        const budgets = await this.budgetRepo.findByPeriod(options.startDate, options.endDate);
        const categories = await this.categoryRepo.findAll();

        return await this.exportService.exportData(options, incomes, expenses, budgets, categories);
    }
}
