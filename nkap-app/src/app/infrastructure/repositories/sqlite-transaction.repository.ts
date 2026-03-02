// === SQLite Transaction Repository ===
import { Injectable } from '@angular/core';
import { eq, and, gte, lte, like, or, desc } from 'drizzle-orm';
import { ITransactionRepository } from '@domain/repositories/transaction.repository';
import { Income, CreateIncomeDTO } from '@domain/entities/income';
import { Expense, CreateExpenseDTO } from '@domain/entities/expense';
import { TransactionFilter } from '@domain/entities/transaction';
import { getDb } from '../database/drizzle-client';
import { incomes, expenses } from '../database/schema';

@Injectable({ providedIn: 'root' })
export class SqliteTransactionRepository implements ITransactionRepository {

    // === Incomes ===

    async findAllIncomes(): Promise<Income[]> {
        const db = getDb();
        const rows = await db.select().from(incomes).orderBy(desc(incomes.createdAt));
        return rows as Income[];
    }

    async createIncome(dto: CreateIncomeDTO): Promise<Income> {
        const db = getDb();
        await db.insert(incomes).values({
            type: dto.type,
            amount: dto.amount,
            source: dto.source,
            note: dto.note ?? null,
            createdAt: dto.createdAt ?? new Date().toISOString(),
        });
        // Fetch last inserted
        const rows = await db.select().from(incomes).orderBy(desc(incomes.id)).limit(1);
        return rows[0] as Income;
    }

    async deleteIncome(id: number): Promise<void> {
        const db = getDb();
        await db.delete(incomes).where(eq(incomes.id, id));
    }

    // === Expenses ===

    async findAllExpenses(): Promise<Expense[]> {
        const db = getDb();
        const rows = await db.select().from(expenses).orderBy(desc(expenses.createdAt));
        return rows as Expense[];
    }

    async createExpense(dto: CreateExpenseDTO): Promise<Expense> {
        const db = getDb();
        await db.insert(expenses).values({
            type: dto.type,
            amount: dto.amount,
            purpose: dto.purpose,
            budgetId: dto.budgetId ?? null,
            destination: dto.destination ?? null,
            note: dto.note ?? null,
            createdAt: dto.createdAt ?? new Date().toISOString(),
        });
        // Fetch last inserted
        const rows = await db.select().from(expenses).orderBy(desc(expenses.id)).limit(1);
        return rows[0] as Expense;
    }

    async deleteExpense(id: number): Promise<void> {
        const db = getDb();
        await db.delete(expenses).where(eq(expenses.id, id));
    }

    // === Combined Queries ===

    async findByDateRange(startDate: string, endDate: string): Promise<{ incomes: Income[]; expenses: Expense[] }> {
        const db = getDb();
        const incomeRows = await db.select().from(incomes)
            .where(and(gte(incomes.createdAt, startDate), lte(incomes.createdAt, endDate)))
            .orderBy(desc(incomes.createdAt));
        const expenseRows = await db.select().from(expenses)
            .where(and(gte(expenses.createdAt, startDate), lte(expenses.createdAt, endDate)))
            .orderBy(desc(expenses.createdAt));
        return { incomes: incomeRows as Income[], expenses: expenseRows as Expense[] };
    }

    async findFiltered(filter: TransactionFilter): Promise<{ incomes: Income[]; expenses: Expense[] }> {
        const db = getDb();
        let filteredIncomes: Income[] = [];
        let filteredExpenses: Expense[] = [];

        const shouldIncludeIncomes = !filter.type || filter.type === 'all' || filter.type === 'income' || filter.type === 'emprunt';
        const shouldIncludeExpenses = !filter.type || filter.type === 'all' || filter.type === 'expense' || filter.type === 'pret';

        if (shouldIncludeIncomes) {
            let query = db.select().from(incomes);
            const conditions = [];
            if (filter.type === 'emprunt') conditions.push(eq(incomes.type, 'emprunt'));
            if (filter.startDate) conditions.push(gte(incomes.createdAt, filter.startDate));
            if (filter.endDate) conditions.push(lte(incomes.createdAt, filter.endDate));
            if (filter.search) conditions.push(or(like(incomes.source, `%${filter.search}%`), like(incomes.note, `%${filter.search}%`))!);
            if (conditions.length > 0) query = query.where(and(...conditions)) as typeof query;
            filteredIncomes = await query.orderBy(desc(incomes.createdAt)) as Income[];
        }

        if (shouldIncludeExpenses) {
            let query = db.select().from(expenses);
            const conditions = [];
            if (filter.type === 'pret') conditions.push(eq(expenses.type, 'pret'));
            if (filter.startDate) conditions.push(gte(expenses.createdAt, filter.startDate));
            if (filter.endDate) conditions.push(lte(expenses.createdAt, filter.endDate));
            if (filter.search) conditions.push(or(like(expenses.purpose, `%${filter.search}%`), like(expenses.destination, `%${filter.search}%`))!);
            if (conditions.length > 0) query = query.where(and(...conditions)) as typeof query;
            filteredExpenses = await query.orderBy(desc(expenses.createdAt)) as Expense[];
        }

        return { incomes: filteredIncomes, expenses: filteredExpenses };
    }
}
