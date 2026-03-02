// === SQLite Category Repository — Direct SQL ===
import { Injectable } from '@angular/core';
import { ICategoryRepository } from '@domain/repositories/category.repository';
import { Category } from '@domain/entities/category';
import { dbQuery, dbRun } from '../database/drizzle-client';

@Injectable({ providedIn: 'root' })
export class SqliteCategoryRepository implements ICategoryRepository {

    async findAll(): Promise<Category[]> {
        const rows = await dbQuery('SELECT * FROM categories ORDER BY id');
        return rows.map(r => this.toEntity(r));
    }

    async findById(id: number): Promise<Category | null> {
        const rows = await dbQuery('SELECT * FROM categories WHERE id = ?', [id]);
        return rows.length > 0 ? this.toEntity(rows[0]) : null;
    }

    async create(category: Omit<Category, 'id'>): Promise<Category> {
        await dbRun(
            'INSERT INTO categories (name, icon, color) VALUES (?, ?, ?)',
            [category.name, category.icon, category.color]
        );
        const rows = await dbQuery('SELECT * FROM categories WHERE name = ?', [category.name]);
        return this.toEntity(rows[0]);
    }

    private toEntity(row: any): Category {
        return { id: row.id, name: row.name, icon: row.icon, color: row.color };
    }
}
