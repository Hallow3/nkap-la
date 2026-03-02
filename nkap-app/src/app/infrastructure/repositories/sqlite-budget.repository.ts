// === SQLite Budget Repository — Direct SQL ===
import { Injectable } from '@angular/core';
import { IBudgetRepository } from '@domain/repositories/budget.repository';
import { Budget, CreateBudgetDTO } from '@domain/entities/budget';
import { dbQuery, dbRun } from '../database/drizzle-client';

@Injectable({ providedIn: 'root' })
export class SqliteBudgetRepository implements IBudgetRepository {

    async findAll(): Promise<Budget[]> {
        const rows = await dbQuery('SELECT * FROM budgets ORDER BY id DESC');
        return rows.map(r => this.toEntity(r));
    }

    async findById(id: number): Promise<Budget | null> {
        const rows = await dbQuery('SELECT * FROM budgets WHERE id = ?', [id]);
        return rows.length > 0 ? this.toEntity(rows[0]) : null;
    }

    async findByPeriod(startDate: string, endDate: string): Promise<Budget[]> {
        const rows = await dbQuery(
            'SELECT * FROM budgets WHERE period_start >= ? AND period_end <= ?',
            [startDate, endDate]
        );
        return rows.map(r => this.toEntity(r));
    }

    async create(dto: CreateBudgetDTO): Promise<Budget> {
        const now = new Date().toISOString();
        await dbRun(
            'INSERT INTO budgets (category_id, amount, spent, period_start, period_end, is_recurring, frequency, created_at) VALUES (?, ?, 0, ?, ?, ?, ?, ?)',
            [dto.categoryId, dto.amount, dto.periodStart, dto.periodEnd, dto.isRecurring ? 1 : 0, dto.frequency ?? null, now]
        );
        const rows = await dbQuery('SELECT * FROM budgets ORDER BY id DESC LIMIT 1');
        return this.toEntity(rows[0]);
    }

    async update(id: number, updates: Partial<Budget>): Promise<void> {
        const sets: string[] = [];
        const params: any[] = [];
        if (updates.amount !== undefined) { sets.push('amount = ?'); params.push(updates.amount); }
        if (updates.isRecurring !== undefined) { sets.push('is_recurring = ?'); params.push(updates.isRecurring ? 1 : 0); }
        if (updates.frequency !== undefined) { sets.push('frequency = ?'); params.push(updates.frequency); }
        if (updates.periodStart !== undefined) { sets.push('period_start = ?'); params.push(updates.periodStart); }
        if (updates.periodEnd !== undefined) { sets.push('period_end = ?'); params.push(updates.periodEnd); }
        if (sets.length === 0) return;
        params.push(id);
        await dbRun(`UPDATE budgets SET ${sets.join(', ')} WHERE id = ?`, params);
    }

    async updateSpent(id: number, spent: number): Promise<void> {
        await dbRun('UPDATE budgets SET spent = ? WHERE id = ?', [spent, id]);
    }

    async delete(id: number): Promise<void> {
        await dbRun('DELETE FROM budgets WHERE id = ?', [id]);
    }

    private toEntity(row: any): Budget {
        return {
            id: row.id,
            categoryId: row.category_id,
            amount: row.amount,
            spent: row.spent ?? 0,
            periodStart: row.period_start,
            periodEnd: row.period_end,
            isRecurring: !!row.is_recurring,
            frequency: row.frequency,
            createdAt: new Date(row.created_at || Date.now()),
        };
    }
}
