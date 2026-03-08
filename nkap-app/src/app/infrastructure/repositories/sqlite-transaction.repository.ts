// === SQLite Transaction Repository — Direct SQL ===
import { Injectable } from '@angular/core';
import { ITransactionRepository } from '@domain/repositories/transaction.repository';
import { Income, CreateIncomeDTO } from '@domain/entities/income';
import { Expense, CreateExpenseDTO } from '@domain/entities/expense';
import { TransactionFilter } from '@domain/entities/transaction';
import { dbQuery, dbRun } from '../database/drizzle-client';

@Injectable({ providedIn: 'root' })
export class SqliteTransactionRepository implements ITransactionRepository {

    // === Incomes ===

    async findAllIncomes(): Promise<Income[]> {
        const rows = await dbQuery('SELECT * FROM incomes ORDER BY created_at DESC');
        return rows.map((r: any) => this.toIncome(r));
    }

    async createIncome(dto: CreateIncomeDTO): Promise<Income> {
        const now = dto.createdAt ?? new Date().toISOString();
        await dbRun(
            'INSERT INTO incomes (type, amount, source, note, created_at) VALUES (?, ?, ?, ?, ?)',
            [dto.type, dto.amount, dto.source, dto.note ?? null, now]
        );
        const rows = await dbQuery('SELECT * FROM incomes ORDER BY id DESC LIMIT 1');
        return this.toIncome(rows[0]);
    }

    async updateIncome(income: Income): Promise<void> {
        await dbRun(
            'UPDATE incomes SET type = ?, amount = ?, source = ?, note = ? WHERE id = ?',
            [income.type, income.amount, income.source, income.note ?? null, income.id]
        );
    }

    async deleteIncome(id: number): Promise<void> {
        await dbRun('DELETE FROM incomes WHERE id = ?', [id]);
    }

    // === Expenses ===

    async findAllExpenses(): Promise<Expense[]> {
        const rows = await dbQuery('SELECT * FROM expenses ORDER BY created_at DESC');
        return rows.map((r: any) => this.toExpense(r));
    }

    async createExpense(dto: CreateExpenseDTO): Promise<Expense> {
        const now = dto.createdAt ?? new Date().toISOString();
        await dbRun(
            'INSERT INTO expenses (type, amount, purpose, budget_id, destination, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [dto.type, dto.amount, dto.purpose, dto.budgetId ?? null, dto.destination ?? null, dto.note ?? null, now]
        );
        const rows = await dbQuery('SELECT * FROM expenses ORDER BY id DESC LIMIT 1');
        return this.toExpense(rows[0]);
    }

    async updateExpense(expense: Expense): Promise<void> {
        await dbRun(
            'UPDATE expenses SET type = ?, amount = ?, purpose = ?, budget_id = ?, destination = ?, note = ? WHERE id = ?',
            [expense.type, expense.amount, expense.purpose, expense.budgetId ?? null, expense.destination ?? null, expense.note ?? null, expense.id]
        );
    }

    async deleteExpense(id: number): Promise<void> {
        await dbRun('DELETE FROM expenses WHERE id = ?', [id]);
    }

    // === Combined Queries ===

    async findByDateRange(startDate: string, endDate: string): Promise<{ incomes: Income[]; expenses: Expense[] }> {
        const incomeRows = await dbQuery(
            'SELECT * FROM incomes WHERE created_at >= ? AND created_at <= ? ORDER BY created_at DESC',
            [startDate, endDate]
        );
        const expenseRows = await dbQuery(
            'SELECT * FROM expenses WHERE created_at >= ? AND created_at <= ? ORDER BY created_at DESC',
            [startDate, endDate]
        );
        return {
            incomes: incomeRows.map((r: any) => this.toIncome(r)),
            expenses: expenseRows.map((r: any) => this.toExpense(r)),
        };
    }

    async findFiltered(filter: TransactionFilter): Promise<{ incomes: Income[]; expenses: Expense[] }> {
        let incomes: Income[] = [];
        let expenses: Expense[] = [];

        const shouldIncludeIncomes = !filter.type || filter.type === 'all' || filter.type === 'income' || filter.type === 'emprunt';
        const shouldIncludeExpenses = !filter.type || filter.type === 'all' || filter.type === 'expense' || filter.type === 'pret';

        if (shouldIncludeIncomes) {
            let sql = 'SELECT * FROM incomes WHERE 1=1';
            const params: any[] = [];
            if (filter.type === 'emprunt') { sql += ' AND type = ?'; params.push('emprunt'); }
            if (filter.startDate) { sql += ' AND created_at >= ?'; params.push(filter.startDate); }
            if (filter.endDate) { sql += ' AND created_at <= ?'; params.push(filter.endDate); }
            if (filter.search) { sql += ' AND (source LIKE ? OR note LIKE ?)'; params.push(`%${filter.search}%`, `%${filter.search}%`); }
            sql += ' ORDER BY created_at DESC';
            const rows = await dbQuery(sql, params);
            incomes = rows.map((r: any) => this.toIncome(r));
        }

        if (shouldIncludeExpenses) {
            let sql = 'SELECT * FROM expenses WHERE 1=1';
            const params: any[] = [];
            if (filter.type === 'pret') { sql += ' AND type = ?'; params.push('pret'); }
            if (filter.startDate) { sql += ' AND created_at >= ?'; params.push(filter.startDate); }
            if (filter.endDate) { sql += ' AND created_at <= ?'; params.push(filter.endDate); }
            if (filter.search) { sql += ' AND (purpose LIKE ? OR destination LIKE ?)'; params.push(`%${filter.search}%`, `%${filter.search}%`); }
            sql += ' ORDER BY created_at DESC';
            const rows = await dbQuery(sql, params);
            expenses = rows.map((r: any) => this.toExpense(r));
        }

        return { incomes, expenses };
    }

    // === Mappers ===

    private toIncome(row: any): Income {
        return {
            id: row.id,
            type: row.type,
            amount: row.amount,
            source: row.source,
            note: row.note,
            createdAt: row.created_at ?? new Date().toISOString(),
        };
    }

    private toExpense(row: any): Expense {
        return {
            id: row.id,
            type: row.type,
            amount: row.amount,
            purpose: row.purpose,
            budgetId: row.budget_id ?? null,
            destination: row.destination,
            note: row.note,
            createdAt: row.created_at ?? new Date().toISOString(),
        };
    }
}
