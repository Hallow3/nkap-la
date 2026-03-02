// === SQLite Balance Repository ===
import { Injectable } from '@angular/core';
import { eq } from 'drizzle-orm';
import { IBalanceRepository } from '@domain/repositories/balance.repository';
import { Balance, CreateBalanceDTO } from '@domain/entities/balance';
import { getDb } from '../database/drizzle-client';
import { settings } from '../database/schema';

@Injectable({ providedIn: 'root' })
export class SqliteBalanceRepository implements IBalanceRepository {

    async get(): Promise<Balance | null> {
        const db = getDb();
        const rows = await db.select().from(settings).limit(1);
        if (rows.length === 0) return null;
        return this.toEntity(rows[0]);
    }

    async initialize(dto: CreateBalanceDTO): Promise<Balance> {
        const db = getDb();
        const now = new Date().toISOString();
        await db.insert(settings).values({
            initialAmount: dto.initialAmount,
            currentAmount: dto.initialAmount,
            criticalThreshold: dto.criticalThreshold,
            currency: dto.currency ?? 'XAF',
            createdAt: now,
            updatedAt: now,
        });
        // Fetch the just-inserted row
        const rows = await db.select().from(settings).limit(1);
        return this.toEntity(rows[0]);
    }

    async updateCurrentAmount(amount: number): Promise<void> {
        const db = getDb();
        const balance = await this.get();
        if (!balance) throw new Error('Balance not initialized');
        await db.update(settings)
            .set({ currentAmount: amount, updatedAt: new Date().toISOString() })
            .where(eq(settings.id, balance.id));
    }

    async updateThreshold(threshold: number): Promise<void> {
        const db = getDb();
        const balance = await this.get();
        if (!balance) throw new Error('Balance not initialized');
        await db.update(settings)
            .set({ criticalThreshold: threshold, updatedAt: new Date().toISOString() })
            .where(eq(settings.id, balance.id));
    }

    private toEntity(row: typeof settings.$inferSelect): Balance {
        return {
            id: row.id,
            initialAmount: row.initialAmount,
            currentAmount: row.currentAmount,
            criticalThreshold: row.criticalThreshold,
            currency: row.currency as Balance['currency'],
            createdAt: new Date(row.createdAt),
            updatedAt: new Date(row.updatedAt),
        };
    }
}
