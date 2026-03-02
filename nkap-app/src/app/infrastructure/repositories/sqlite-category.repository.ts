// === SQLite Category Repository ===
import { Injectable } from '@angular/core';
import { eq } from 'drizzle-orm';
import { ICategoryRepository } from '@domain/repositories/category.repository';
import { Category } from '@domain/entities/category';
import { getDb } from '../database/drizzle-client';
import { categories } from '../database/schema';

@Injectable({ providedIn: 'root' })
export class SqliteCategoryRepository implements ICategoryRepository {

    async findAll(): Promise<Category[]> {
        const db = getDb();
        return await db.select().from(categories);
    }

    async findById(id: number): Promise<Category | null> {
        const db = getDb();
        const rows = await db.select().from(categories).where(eq(categories.id, id));
        return rows[0] ?? null;
    }

    async create(category: Omit<Category, 'id'>): Promise<Category> {
        const db = getDb();
        await db.insert(categories).values(category);
        // Fetch last inserted
        const rows = await db.select().from(categories).where(eq(categories.name, category.name));
        return rows[0];
    }
}
