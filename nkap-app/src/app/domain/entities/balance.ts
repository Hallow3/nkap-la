// === Entity: Balance ===
import { Currency } from '../value-objects/money';

export interface Balance {
    id: number;
    userName: string | null;
    initialAmount: number;
    currentAmount: number;
    criticalThreshold: number;
    currency: Currency;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateBalanceDTO {
    userName?: string;
    initialAmount: number;
    criticalThreshold: number;
    currency?: Currency;
}
