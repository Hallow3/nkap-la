// === Repository Interface: Balance ===
import { Balance, CreateBalanceDTO } from '../entities/balance';

export interface IBalanceRepository {
    get(): Promise<Balance | null>;
    initialize(dto: CreateBalanceDTO): Promise<Balance>;
    updateCurrentAmount(amount: number): Promise<void>;
    updateThreshold(threshold: number): Promise<void>;
    updateUserName(name: string): Promise<void>;
    updateCurrency(currency: string): Promise<void>;
}
