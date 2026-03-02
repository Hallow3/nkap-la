// === SQLite Budget Repository ===
import { Injectable } from '@angular/core';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { IBudgetRepository } from '@domain/repositories/budget.repository';
import { Budget, CreateBudgetDTO } from '@domain/entities/budget';
import { getDb } from '../database/drizzle-client';
import { budgets } from '../database/schema';

@Injectable({ providedIn: 'root' })
export class SqliteBudgetRepository implements IBudgetRepository {

    async findAll(): Promise<Budget[]> {
        const db = getDb();
        const rows = await db.select().from(budgets);
        return rows.map(r => this.toEntity(r));
    }

    async findById(id: number): Promise<Budget | null> {
        const db = getDb();
        const rows = await db.select().from(budgets).where(eq(budgets.id, id));
        return rows[0] ? this.toEntity(rows[0]) : null;
    }

    async findByPeriod(startDate: string, endDate: string): Promise<Budget[]> {
        const db = getDb();
        const rows = await db.select().from(budgets).where(
            and(gte(budgets.periodStart, startDate), lte(budgets.periodEnd, endDate))
        );
        return rows.map(r => this.toEntity(r));
    }

    async create(dto: CreateBudgetDTO): Promise<Budget> {
        const db = getDb();
        await db.insert(budgets).values({
            categoryId: dto.categoryId,
            amount: dto.amount,
            spent: 0,
            periodStart: dto.periodStart,
            periodEnd: dto.periodEnd,
            isRecurring: dto.isRecurring,
            frequency: dto.frequency ?? null,
            createdAt: new Date().toISOString(),
        });
        // Fetch last inserted
        const rows = await db.select().from(budgets).orderBy(desc(budgets.id)).limit(1);
        return this.toEntity(rows[0]);
    }

    async update(id: number, updates: Partial<Budget>): Promise<void> {
        const db = getDb();
        const values: Record<string, unknown> = {};
        if (updates.amount !== undefined) values['amount'] = updates.amount;
        if (updates.isRecurring !== undefined) values['isRecurring'] = updates.isRecurring;
        if (updates.frequency !== undefined) values['frequency'] = updates.frequency;
        if (updates.periodStart !== undefined) values['periodStart'] = updates.periodStart;
        if (updates.periodEnd !== undefined) values['periodEnd'] = updates.periodEnd;
        await db.update(budgets).set(values).where(eq(budgets.id, id));
    }

    async updateSpent(id: number, spent: number): Promise<void> {
        const db = getDb();
        await db.update(budgets).set({ spent }).where(eq(budgets.id, id));
    }

    async delete(id: number): Promise<void> {
        const db = getDb();
        await db.delete(budgets).where(eq(budgets.id, id));
    }

    private toEntity(row: typeof budgets.$inferSelect): Budget {
        return {
            id: row.id,
            categoryId: row.categoryId,
            amount: row.amount,
            spent: row.spent,
            periodStart: row.periodStart,
            periodEnd: row.periodEnd,
            isRecurring: row.isRecurring,
            frequency: row.frequency as Budget['frequency'],
            createdAt: new Date(row.createdAt),
        };
    }
}
