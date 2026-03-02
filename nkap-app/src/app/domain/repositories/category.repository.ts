// === Repository Interface: Category ===
import { Category } from '../entities/category';

export interface ICategoryRepository {
    findAll(): Promise<Category[]>;
    findById(id: number): Promise<Category | null>;
    create(category: Omit<Category, 'id'>): Promise<Category>;
}
