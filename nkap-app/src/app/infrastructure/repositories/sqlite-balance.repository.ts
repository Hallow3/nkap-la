// === SQLite Balance Repository — Direct SQL ===
import { Injectable } from '@angular/core';
import { IBalanceRepository } from '@domain/repositories/balance.repository';
import { Balance, CreateBalanceDTO } from '@domain/entities/balance';
import { dbQuery, dbRun } from '../database/drizzle-client';

@Injectable({ providedIn: 'root' })
export class SqliteBalanceRepository implements IBalanceRepository {

    async get(): Promise<Balance | null> {
        const rows = await dbQuery('SELECT * FROM settings LIMIT 1');
        if (rows.length === 0) return null;
        return this.toEntity(rows[0]);
    }

    async initialize(dto: CreateBalanceDTO): Promise<Balance> {
        const now = new Date().toISOString();
        const existing = await this.get();
        if (existing) {
            await dbRun(
                'UPDATE settings SET initial_amount = ?, current_amount = ?, critical_threshold = ?, user_name = ?, updated_at = ? WHERE id = ?',
                [dto.initialAmount, dto.initialAmount, dto.criticalThreshold, dto.userName ?? '', now, existing.id]
            );
        } else {
            await dbRun(
                'INSERT INTO settings (initial_amount, current_amount, critical_threshold, user_name, currency, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [dto.initialAmount, dto.initialAmount, dto.criticalThreshold, dto.userName ?? '', dto.currency ?? 'XAF', now, now]
            );
        }
        return (await this.get())!;
    }

    async updateCurrentAmount(amount: number): Promise<void> {
        const balance = await this.get();
        if (!balance) throw new Error('Balance not initialized');
        await dbRun(
            'UPDATE settings SET current_amount = ?, updated_at = ? WHERE id = ?',
            [amount, new Date().toISOString(), balance.id]
        );
    }

    async updateThreshold(threshold: number): Promise<void> {
        const balance = await this.get();
        if (!balance) throw new Error('Balance not initialized');
        await dbRun(
            'UPDATE settings SET critical_threshold = ?, updated_at = ? WHERE id = ?',
            [threshold, new Date().toISOString(), balance.id]
        );
    }

    async updateUserName(name: string): Promise<void> {
        const balance = await this.get();
        if (!balance) throw new Error('Balance not initialized');
        await dbRun(
            'UPDATE settings SET user_name = ?, updated_at = ? WHERE id = ?',
            [name, new Date().toISOString(), balance.id]
        );
    }

    async updateCurrency(currency: string): Promise<void> {
        const balance = await this.get();
        if (!balance) throw new Error('Balance not initialized');
        await dbRun(
            'UPDATE settings SET currency = ?, updated_at = ? WHERE id = ?',
            [currency, new Date().toISOString(), balance.id]
        );
    }

    private toEntity(row: any): Balance {
        return {
            id: row.id,
            userName: row.user_name || null,
            initialAmount: row.initial_amount,
            currentAmount: row.current_amount,
            criticalThreshold: row.critical_threshold,
            currency: row.currency ?? 'XAF',
            createdAt: new Date(row.created_at || Date.now()),
            updatedAt: new Date(row.updated_at || Date.now()),
        };
    }
}
