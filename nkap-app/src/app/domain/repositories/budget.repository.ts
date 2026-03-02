// === Repository Interface: Budget ===
import { Budget, CreateBudgetDTO } from '../entities/budget';

export interface IBudgetRepository {
    findAll(): Promise<Budget[]>;
    findById(id: number): Promise<Budget | null>;
    findByPeriod(startDate: string, endDate: string): Promise<Budget[]>;
    create(dto: CreateBudgetDTO): Promise<Budget>;
    update(id: number, updates: Partial<Budget>): Promise<void>;
    updateSpent(id: number, spent: number): Promise<void>;
    delete(id: number): Promise<void>;
}
